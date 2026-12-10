// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {SafeERC20} from "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title MarketplaceEscrow
 * @notice Permissioned marketplace escrow for e-commerce orders.
 *
 * The contract holds a sandbox settlement token. In production the token would
 * be a bank-issued tokenised deposit, while the regulated operator's fiat trust
 * account remains the legal source of funds. Release rules are deterministic;
 * disputes are resolved by an authorised arbiter.
 */
contract MarketplaceEscrow is AccessControl, Pausable, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    bytes32 public constant ARBITER_ROLE = keccak256("ARBITER_ROLE");

    enum Status {
        None,
        Funded,
        Released,
        Refunded,
        Disputed,
        Resolved
    }

    struct Escrow {
        bytes32 orderId;
        address buyer;
        address seller;
        uint256 amount;
        uint256 fee;
        uint64 createdAt;
        uint64 releaseAfter;
        Status status;
        string metadataURI;
    }

    IERC20 public immutable token;
    address public feeRecipient;
    mapping(bytes32 => Escrow) private _escrows;

    event EscrowCreated(
        bytes32 indexed orderId,
        address indexed buyer,
        address indexed seller,
        uint256 amount,
        uint256 fee,
        uint64 releaseAfter
    );
    event EscrowReleased(
        bytes32 indexed orderId,
        address indexed seller,
        uint256 amount,
        uint256 fee
    );
    event EscrowRefunded(bytes32 indexed orderId, address indexed buyer, uint256 amount);
    event EscrowDisputed(bytes32 indexed orderId, address indexed buyer, string reason);
    event EscrowResolved(
        bytes32 indexed orderId,
        address indexed winner,
        uint256 amount,
        bool releasedToSeller
    );

    error EscrowExists(bytes32 orderId);
    error EscrowNotFound(bytes32 orderId);
    error InvalidStatus(Status current);
    error NotBuyer();
    error NotSeller();
    error TooEarly(uint64 releaseAfter);
    error InvalidAmount();

    constructor(address tokenAddress, address admin, address feeRecipient_) {
        require(tokenAddress != address(0), "token required");
        require(admin != address(0), "admin required");
        require(feeRecipient_ != address(0), "fee recipient required");
        token = IERC20(tokenAddress);
        feeRecipient = feeRecipient_;
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(OPERATOR_ROLE, admin);
        _grantRole(ARBITER_ROLE, admin);
    }

    function createEscrow(
        bytes32 orderId,
        address seller,
        uint256 amount,
        uint256 fee,
        uint64 releaseAfter,
        string calldata metadataURI
    ) external nonReentrant whenNotPaused {
        if (orderId == bytes32(0)) revert InvalidAmount();
        if (_escrows[orderId].status != Status.None) revert EscrowExists(orderId);
        if (seller == address(0) || seller == msg.sender) revert InvalidAmount();
        if (amount == 0) revert InvalidAmount();
        if (releaseAfter < block.timestamp) revert TooEarly(releaseAfter);

        token.safeTransferFrom(msg.sender, address(this), amount + fee);

        _escrows[orderId] = Escrow({
            orderId: orderId,
            buyer: msg.sender,
            seller: seller,
            amount: amount,
            fee: fee,
            createdAt: uint64(block.timestamp),
            releaseAfter: releaseAfter,
            status: Status.Funded,
            metadataURI: metadataURI
        });

        emit EscrowCreated(orderId, msg.sender, seller, amount, fee, releaseAfter);
    }

    function release(bytes32 orderId) external nonReentrant whenNotPaused {
        Escrow storage escrow = _escrows[orderId];
        if (escrow.status == Status.None) revert EscrowNotFound(orderId);
        if (escrow.status != Status.Funded) revert InvalidStatus(escrow.status);
        if (msg.sender != escrow.buyer && !hasRole(OPERATOR_ROLE, msg.sender)) {
            revert NotBuyer();
        }
        if (block.timestamp < escrow.releaseAfter) revert TooEarly(escrow.releaseAfter);

        escrow.status = Status.Released;
        token.safeTransfer(escrow.seller, escrow.amount);
        if (escrow.fee > 0) token.safeTransfer(feeRecipient, escrow.fee);

        emit EscrowReleased(orderId, escrow.seller, escrow.amount, escrow.fee);
    }

    function refund(bytes32 orderId) external nonReentrant whenNotPaused {
        Escrow storage escrow = _escrows[orderId];
        if (escrow.status == Status.None) revert EscrowNotFound(orderId);
        if (escrow.status != Status.Funded && escrow.status != Status.Disputed) {
            revert InvalidStatus(escrow.status);
        }
        if (msg.sender != escrow.seller && !hasRole(OPERATOR_ROLE, msg.sender)) {
            revert NotSeller();
        }

        escrow.status = Status.Refunded;
        token.safeTransfer(escrow.buyer, escrow.amount + escrow.fee);

        emit EscrowRefunded(orderId, escrow.buyer, escrow.amount + escrow.fee);
    }

    function dispute(bytes32 orderId, string calldata reason)
        external
        whenNotPaused
    {
        Escrow storage escrow = _escrows[orderId];
        if (escrow.status == Status.None) revert EscrowNotFound(orderId);
        if (escrow.status != Status.Funded) revert InvalidStatus(escrow.status);
        if (msg.sender != escrow.buyer) revert NotBuyer();

        escrow.status = Status.Disputed;
        emit EscrowDisputed(orderId, escrow.buyer, reason);
    }

    function resolve(bytes32 orderId, bool releaseToSeller)
        external
        nonReentrant
        onlyRole(ARBITER_ROLE)
    {
        Escrow storage escrow = _escrows[orderId];
        if (escrow.status == Status.None) revert EscrowNotFound(orderId);
        if (escrow.status != Status.Disputed) revert InvalidStatus(escrow.status);

        escrow.status = Status.Resolved;
        if (releaseToSeller) {
            token.safeTransfer(escrow.seller, escrow.amount);
            if (escrow.fee > 0) token.safeTransfer(feeRecipient, escrow.fee);
            emit EscrowResolved(orderId, escrow.seller, escrow.amount, true);
        } else {
            token.safeTransfer(escrow.buyer, escrow.amount + escrow.fee);
            emit EscrowResolved(orderId, escrow.buyer, escrow.amount + escrow.fee, false);
        }
    }

    function getEscrow(bytes32 orderId) external view returns (Escrow memory) {
        if (_escrows[orderId].status == Status.None) revert EscrowNotFound(orderId);
        return _escrows[orderId];
    }

    function setFeeRecipient(address next) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(next != address(0), "fee recipient required");
        feeRecipient = next;
    }

    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }
}
