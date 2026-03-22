// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./Owned.sol";

contract AgentIdentityRegistry is Owned {
    struct AgentRecord {
        address agentAddress;
        string metadataURI;
        uint64 updatedAt;
        bool exists;
    }

    mapping(bytes32 => AgentRecord) private agentRecords;

    event AgentRegistered(bytes32 indexed agentId, address indexed agentAddress, string metadataURI);

    constructor(address initialOwner) Owned(initialOwner) {}

    function registerAgent(bytes32 agentId, address agentAddress, string calldata metadataURI) external onlyOwner {
        agentRecords[agentId] = AgentRecord({
            agentAddress: agentAddress,
            metadataURI: metadataURI,
            updatedAt: uint64(block.timestamp),
            exists: true
        });
        emit AgentRegistered(agentId, agentAddress, metadataURI);
    }

    function getAgent(bytes32 agentId) external view returns (address) {
        return agentRecords[agentId].agentAddress;
    }

    function getAgentRecord(bytes32 agentId)
        external
        view
        returns (address agentAddress, string memory metadataURI, uint256 updatedAt, bool exists)
    {
        AgentRecord memory record = agentRecords[agentId];
        return (record.agentAddress, record.metadataURI, uint256(record.updatedAt), record.exists);
    }
}
