// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./Owned.sol";

contract ClaimValidationRegistry is Owned {
    struct ValidationRecord {
        address validator;
        uint256 score;
        bool approved;
        uint64 timestamp;
        bool exists;
    }

    mapping(bytes32 => ValidationRecord) private validations;

    event ValidationRecorded(bytes32 indexed claimId, address indexed validator, uint256 score, bool approved);

    constructor(address initialOwner) Owned(initialOwner) {}

    function recordValidation(bytes32 claimId, address validator, uint256 score, bool approved) external onlyOwner {
        validations[claimId] = ValidationRecord({
            validator: validator,
            score: score,
            approved: approved,
            timestamp: uint64(block.timestamp),
            exists: true
        });
        emit ValidationRecorded(claimId, validator, score, approved);
    }

    function getValidation(bytes32 claimId)
        external
        view
        returns (address validator, uint256 score, bool approved, uint256 timestamp, bool exists)
    {
        ValidationRecord memory record = validations[claimId];
        return (record.validator, record.score, record.approved, uint256(record.timestamp), record.exists);
    }
}
