// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./Owned.sol";

contract ClaimSettlementRegistry is Owned {
    struct FinalizationRecord {
        bytes32 payloadHash;
        address recorder;
        uint64 timestamp;
        bool exists;
    }

    mapping(bytes32 => FinalizationRecord) private finalizations;

    event ClaimFinalized(bytes32 indexed claimId, bytes32 indexed payloadHash, address indexed recorder);

    constructor(address initialOwner) Owned(initialOwner) {}

    function recordClaimFinalized(bytes32 claimId, bytes32 payloadHash) external onlyOwner {
        finalizations[claimId] = FinalizationRecord({
            payloadHash: payloadHash,
            recorder: msg.sender,
            timestamp: uint64(block.timestamp),
            exists: true
        });
        emit ClaimFinalized(claimId, payloadHash, msg.sender);
    }

    function getClaimFinalization(bytes32 claimId)
        external
        view
        returns (bytes32 payloadHash, address recorder, uint256 timestamp, bool exists)
    {
        FinalizationRecord memory record = finalizations[claimId];
        return (record.payloadHash, record.recorder, uint256(record.timestamp), record.exists);
    }
}
