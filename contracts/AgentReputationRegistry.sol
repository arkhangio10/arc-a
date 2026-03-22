// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./Owned.sol";

contract AgentReputationRegistry is Owned {
    struct ReputationRecord {
        int256 totalDelta;
        bytes32 lastClaimId;
        uint64 updatedAt;
        bool exists;
    }

    mapping(bytes32 => ReputationRecord) private reputations;

    event ReputationDeltaRecorded(bytes32 indexed agentId, int256 delta, bytes32 indexed claimId, int256 totalDelta);

    constructor(address initialOwner) Owned(initialOwner) {}

    function recordReputationDelta(bytes32 agentId, int256 delta, bytes32 claimId) external onlyOwner {
        ReputationRecord storage record = reputations[agentId];
        record.totalDelta += delta;
        record.lastClaimId = claimId;
        record.updatedAt = uint64(block.timestamp);
        record.exists = true;

        emit ReputationDeltaRecorded(agentId, delta, claimId, record.totalDelta);
    }

    function getReputation(bytes32 agentId)
        external
        view
        returns (int256 totalDelta, bytes32 lastClaimId, uint256 updatedAt, bool exists)
    {
        ReputationRecord memory record = reputations[agentId];
        return (record.totalDelta, record.lastClaimId, uint256(record.updatedAt), record.exists);
    }
}
