// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {Pausable} from "@openzeppelin/contracts/utils/Pausable.sol";
import {MerkleProof} from "@openzeppelin/contracts/utils/cryptography/MerkleProof.sol";

/**
 * @title SettlementRegistry
 * @notice Immutable, permissioned anchors for settlement batches.
 *
 * The fiat ledger remains authoritative. This contract stores a Merkle root of
 * each settlement batch so merchants, banks and auditors can verify that the
 * batch they were shown is the batch that was anchored, without exposing
 * individual payment data on-chain.
 */
contract SettlementRegistry is AccessControl, Pausable {
    bytes32 public constant OPERATOR_ROLE = keccak256("OPERATOR_ROLE");
    bytes32 public constant AUDITOR_ROLE = keccak256("AUDITOR_ROLE");

    struct Anchor {
        bytes32 batchId;
        bytes32 merkleRoot;
        uint256 totalNetMinor;
        uint256 itemCount;
        uint64 settledAt;
        address operator;
        string currency;
        string metadataURI;
        bool revoked;
    }

    mapping(bytes32 => Anchor) private _anchors;
    mapping(bytes32 => bool) private _exists;
    bytes32[] private _batchIds;

    event SettlementAnchored(
        bytes32 indexed batchId,
        bytes32 indexed merkleRoot,
        uint256 totalNetMinor,
        uint256 itemCount,
        string currency,
        address indexed operator,
        string metadataURI
    );
    event AnchorRevoked(bytes32 indexed batchId, string reason);

    error AnchorAlreadyExists(bytes32 batchId);
    error AnchorNotFound(bytes32 batchId);
    error InvalidRoot();
    error InvalidBatch();

    constructor(address admin) {
        require(admin != address(0), "admin required");
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(OPERATOR_ROLE, admin);
        _grantRole(AUDITOR_ROLE, admin);
    }

    function anchorSettlement(
        bytes32 batchId,
        bytes32 merkleRoot,
        uint256 totalNetMinor,
        uint256 itemCount,
        string calldata currency,
        string calldata metadataURI
    ) external onlyRole(OPERATOR_ROLE) whenNotPaused {
        if (batchId == bytes32(0) || merkleRoot == bytes32(0)) revert InvalidBatch();
        if (_exists[batchId]) revert AnchorAlreadyExists(batchId);

        _anchors[batchId] = Anchor({
            batchId: batchId,
            merkleRoot: merkleRoot,
            totalNetMinor: totalNetMinor,
            itemCount: itemCount,
            settledAt: uint64(block.timestamp),
            operator: msg.sender,
            currency: currency,
            metadataURI: metadataURI,
            revoked: false
        });
        _exists[batchId] = true;
        _batchIds.push(batchId);

        emit SettlementAnchored(
            batchId,
            merkleRoot,
            totalNetMinor,
            itemCount,
            currency,
            msg.sender,
            metadataURI
        );
    }

    function revokeAnchor(bytes32 batchId, string calldata reason)
        external
        onlyRole(DEFAULT_ADMIN_ROLE)
    {
        Anchor storage anchor = _anchors[batchId];
        if (!_exists[batchId]) revert AnchorNotFound(batchId);
        anchor.revoked = true;
        emit AnchorRevoked(batchId, reason);
    }

    function verify(
        bytes32 batchId,
        bytes32 leaf,
        bytes32[] calldata proof
    ) external view returns (bool) {
        Anchor storage anchor = _anchors[batchId];
        if (!_exists[batchId] || anchor.revoked) return false;
        return MerkleProof.verify(proof, anchor.merkleRoot, leaf);
    }

    function getAnchor(bytes32 batchId) external view returns (Anchor memory) {
        if (!_exists[batchId]) revert AnchorNotFound(batchId);
        return _anchors[batchId];
    }

    function hasAnchor(bytes32 batchId) external view returns (bool) {
        return _exists[batchId];
    }

    function batchCount() external view returns (uint256) {
        return _batchIds.length;
    }

    function batchIdAt(uint256 index) external view returns (bytes32) {
        return _batchIds[index];
    }

    function pause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _pause();
    }

    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }
}
