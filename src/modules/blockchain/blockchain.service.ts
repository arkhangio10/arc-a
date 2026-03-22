export type RecordClaimFinalizedInput = {
  claimId: string;
  encounterId: string;
  payloadHash: `0x${string}`;
};

export type RecordValidationInput = {
  claimId: string;
  validatorId: string;
  validationScore: number;
  approved: boolean;
};

export type RecordReputationInput = {
  agentId: string;
  claimId: string;
  delta: number;
};

export interface BlockchainService {
  recordClaimFinalized(input: RecordClaimFinalizedInput): Promise<{ txHash: `0x${string}` }>;
  recordValidation(input: RecordValidationInput): Promise<{ txHash: `0x${string}` }>;
  recordReputationEvent(input: RecordReputationInput): Promise<{ txHash: `0x${string}` }>;
  getAgentOnchainProfile?(agentId: string): Promise<unknown>;
}
