export const agentIdentityRegistryAbi = [
  {
    type: "function",
    name: "getAgent",
    inputs: [{ name: "agentId", type: "bytes32" }],
    outputs: [{ name: "", type: "address" }],
    stateMutability: "view",
  },
  {
    type: "function",
    name: "getAgentRecord",
    inputs: [{ name: "agentId", type: "bytes32" }],
    outputs: [
      { name: "agentAddress", type: "address" },
      { name: "metadataURI", type: "string" },
      { name: "updatedAt", type: "uint256" },
      { name: "exists", type: "bool" },
    ],
    stateMutability: "view",
  },
] as const;

export const claimSettlementRegistryAbi = [
  {
    type: "function",
    name: "recordClaimFinalized",
    inputs: [
      { name: "claimId", type: "bytes32" },
      { name: "payloadHash", type: "bytes32" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
] as const;

export const claimValidationRegistryAbi = [
  {
    type: "function",
    name: "recordValidation",
    inputs: [
      { name: "claimId", type: "bytes32" },
      { name: "validator", type: "address" },
      { name: "score", type: "uint256" },
      { name: "approved", type: "bool" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
] as const;

export const agentReputationRegistryAbi = [
  {
    type: "function",
    name: "recordReputationDelta",
    inputs: [
      { name: "agentId", type: "bytes32" },
      { name: "delta", type: "int256" },
      { name: "claimId", type: "bytes32" },
    ],
    outputs: [],
    stateMutability: "nonpayable",
  },
] as const;
