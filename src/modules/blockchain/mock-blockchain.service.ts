import { keccak256, stringToBytes } from "viem";
import type {
  BlockchainService,
  RecordClaimFinalizedInput,
  RecordReputationInput,
  RecordValidationInput,
} from "./blockchain.service.js";

function fakeTx(seed: string): `0x${string}` {
  return keccak256(stringToBytes(`mock_tx:${seed}`));
}

export class MockBlockchainService implements BlockchainService {
  async recordClaimFinalized(input: RecordClaimFinalizedInput) {
    return { txHash: fakeTx(`finalize:${input.claimId}:${input.payloadHash}`) };
  }

  async recordValidation(input: RecordValidationInput) {
    return { txHash: fakeTx(`validation:${input.claimId}:${input.validatorId}`) };
  }

  async recordReputationEvent(input: RecordReputationInput) {
    return { txHash: fakeTx(`rep:${input.agentId}:${input.claimId}:${input.delta}`) };
  }

  async getAgentOnchainProfile(agentId: string) {
    return {
      agentId,
      registryAddress: "mock",
      onchain: {
        agentAddress: "0x0000000000000000000000000000000000000000",
        metadataURI: "",
        updatedAt: Date.now(),
        exists: false,
      },
      mock: true,
      reputation: 0,
    };
  }
}
