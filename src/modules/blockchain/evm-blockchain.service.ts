import {
  createPublicClient,
  createWalletClient,
  defineChain,
  http,
  keccak256,
  stringToBytes,
} from "viem";
import { privateKeyToAccount } from "viem/accounts";
import type { Env } from "../../config/env.js";
import type {
  BlockchainService,
  RecordClaimFinalizedInput,
  RecordReputationInput,
  RecordValidationInput,
} from "./blockchain.service.js";
import {
  agentIdentityRegistryAbi,
  agentReputationRegistryAbi,
  claimSettlementRegistryAbi,
  claimValidationRegistryAbi,
} from "./abis.js";

function bytes32FromString(s: string): `0x${string}` {
  return keccak256(stringToBytes(s));
}

function pseudoAddress(seed: string): `0x${string}` {
  const h = keccak256(stringToBytes(seed));
  return `0x${h.slice(2, 42)}` as `0x${string}`;
}

export class EvmBlockchainService implements BlockchainService {
  private readonly chain;
  private readonly walletClient;
  private readonly publicClient;

  constructor(private readonly env: Env) {
    if (!env.RPC_URL || env.CHAIN_ID == null || !env.PRIVATE_KEY) {
      throw new Error("EvmBlockchainService requires RPC_URL, CHAIN_ID, PRIVATE_KEY");
    }
    this.chain = defineChain({
      id: env.CHAIN_ID,
      name: "arc-a-chain",
      nativeCurrency: { name: "Native", symbol: "N", decimals: 18 },
      rpcUrls: { default: { http: [env.RPC_URL] } },
    });
    const account = privateKeyToAccount(env.PRIVATE_KEY as `0x${string}`);
    this.walletClient = createWalletClient({
      account,
      chain: this.chain,
      transport: http(env.RPC_URL),
    });
    this.publicClient = createPublicClient({
      chain: this.chain,
      transport: http(env.RPC_URL),
    });
  }

  async recordClaimFinalized(input: RecordClaimFinalizedInput) {
    const hash = await this.walletClient.writeContract({
      address: this.env.SETTLEMENT_REGISTRY_ADDRESS as `0x${string}`,
      abi: claimSettlementRegistryAbi,
      functionName: "recordClaimFinalized",
      args: [bytes32FromString(input.claimId), input.payloadHash],
    });
    return { txHash: hash };
  }

  async recordValidation(input: RecordValidationInput) {
    const hash = await this.walletClient.writeContract({
      address: this.env.VALIDATION_REGISTRY_ADDRESS as `0x${string}`,
      abi: claimValidationRegistryAbi,
      functionName: "recordValidation",
      args: [
        bytes32FromString(input.claimId),
        pseudoAddress(input.validatorId),
        BigInt(Math.round(input.validationScore * 1000)),
        input.approved,
      ],
    });
    return { txHash: hash };
  }

  async recordReputationEvent(input: RecordReputationInput) {
    const hash = await this.walletClient.writeContract({
      address: this.env.REPUTATION_REGISTRY_ADDRESS as `0x${string}`,
      abi: agentReputationRegistryAbi,
      functionName: "recordReputationDelta",
      args: [bytes32FromString(input.agentId), BigInt(input.delta), bytes32FromString(input.claimId)],
    });
    return { txHash: hash };
  }

  async getAgentOnchainProfile(agentId: string) {
    const data = await this.publicClient.readContract({
      address: this.env.AGENT_REGISTRY_ADDRESS as `0x${string}`,
      abi: agentIdentityRegistryAbi,
      functionName: "getAgentRecord",
      args: [bytes32FromString(agentId)],
    });
    return {
      agentId,
      registryAddress: this.env.AGENT_REGISTRY_ADDRESS,
      onchain: {
        agentAddress: data[0],
        metadataURI: data[1],
        updatedAt: Number(data[2]),
        exists: data[3],
      },
    };
  }
}
