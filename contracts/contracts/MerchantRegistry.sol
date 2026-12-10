// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";

/**
 * @title MerchantRegistry
 * @notice On-chain attestations for merchant KYC status.
 *
 * Only a hash of the KYC package is stored. The underlying documents remain in
 * the regulated operator's encrypted off-chain store. A merchant can prove
 * which KYC version was approved at a point in time without publishing PII.
 */
contract MerchantRegistry is AccessControl {
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");

    struct Merchant {
        bytes32 merchantId;
        bytes32 kycHash;
        address payoutAddress;
        uint64 updatedAt;
        bool active;
    }

    mapping(bytes32 => Merchant) private _merchants;
    mapping(bytes32 => bool) private _exists;

    event MerchantRegistered(
        bytes32 indexed merchantId,
        bytes32 kycHash,
        address indexed payoutAddress,
        address indexed operator
    );
    event MerchantUpdated(
        bytes32 indexed merchantId,
        bytes32 kycHash,
        address indexed payoutAddress
    );
    event MerchantStatusChanged(bytes32 indexed merchantId, bool active);

    error MerchantExists(bytes32 merchantId);
    error MerchantNotFound(bytes32 merchantId);

    constructor(address admin) {
        require(admin != address(0), "admin required");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(OPERATOR_ROLE, admin);
    }

    function registerMerchant(
        bytes32 merchantId,
        bytes32 kycHash,
        address payoutAddress
    ) external onlyRole(OPERATOR_ROLE) {
        if (_exists[merchantId]) revert MerchantExists(merchantId);
        _merchants[merchantId] = Merchant({
            merchantId: merchantId,
            kycHash: kycHash,
            payoutAddress: payoutAddress,
            updatedAt: uint64(block.timestamp),
            active: true
        });
        _exists[merchantId] = true;
        emit MerchantRegistered(merchantId, kycHash, payoutAddress, msg.sender);
    }

    function updateMerchant(
        bytes32 merchantId,
        bytes32 kycHash,
        address payoutAddress
    ) external onlyRole(OPERATOR_ROLE) {
        if (!_exists[merchantId]) revert MerchantNotFound(merchantId);
        Merchant storage merchant = _merchants[merchantId];
        merchant.kycHash = kycHash;
        merchant.payoutAddress = payoutAddress;
        merchant.updatedAt = uint64(block.timestamp);
        emit MerchantUpdated(merchantId, kycHash, payoutAddress);
    }

    function setMerchantStatus(bytes32 merchantId, bool active)
        external
        onlyRole(OPERATOR_ROLE)
    {
        if (!_exists[merchantId]) revert MerchantNotFound(merchantId);
        _merchants[merchantId].active = active;
        emit MerchantStatusChanged(merchantId, active);
    }

    function getMerchant(bytes32 merchantId)
        external
        view
        returns (Merchant memory)
    {
        if (!_exists[merchantId]) revert MerchantNotFound(merchantId);
        return _merchants[merchantId];
    }
}
