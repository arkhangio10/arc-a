import { z } from "zod";

const baseSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().optional(),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace"]).default("info"),

  AI_PROVIDER: z.enum(["openai", "mock"]),
  OPENAI_API_KEY: z.string().optional(),
  OPENAI_BASE_URL: z.string().optional(),

  PAYMENT_PROVIDER: z.enum(["mock", "x402"]),
  MOCK_PAYMENT_AUTO_PAID: z
    .string()
    .optional()
    .transform((v) => {
      if (v === undefined) return true;
      return v === "true" || v === "1";
    }),
  X402_FACILITATOR_URL: z.string().optional(),
  X402_VERIFY_URL: z.string().optional(),
  X402_VERIFY_BEARER_TOKEN: z.string().optional(),
  X402_NETWORK: z.string().default("eip155:43113"),
  X402_ASSET: z.string().default("USDC"),
  X402_RECEIVER_ADDRESS: z.string().optional(),

  BLOCKCHAIN_PROVIDER: z.enum(["mock", "evm"]),
  RPC_URL: z.string().optional(),
  CHAIN_ID: z.coerce.number().optional(),
  CHAIN_NAME: z.string().optional(),
  EXPLORER_TX_BASE_URL: z.string().optional(),
  EXPLORER_ADDRESS_BASE_URL: z.string().optional(),
  PRIVATE_KEY: z.string().optional(),
  AGENT_REGISTRY_ADDRESS: z.string().optional(),
  REPUTATION_REGISTRY_ADDRESS: z.string().optional(),
  VALIDATION_REGISTRY_ADDRESS: z.string().optional(),
  SETTLEMENT_REGISTRY_ADDRESS: z.string().optional(),

  AUTO_VALIDATE_AFTER_FINALIZE: z
    .string()
    .optional()
    .transform((v) => v !== "false" && v !== "0"),
  CORS_ORIGIN: z.string().default("*"),

  /** Demo price shown in x402/mock payment challenge (USD). */
  FINALIZE_PRICE_USD: z.coerce.number().default(0.1),
  DEFAULT_CODER_AGENT_ID: z.string().default("agent_001"),
  DEFAULT_VALIDATOR_AGENT_ID: z.string().default("val_001"),
  DEFAULT_CODER_AGENT_ADDRESS: z.string().optional(),
  DEFAULT_VALIDATOR_AGENT_ADDRESS: z.string().optional(),
  DEFAULT_CODER_AGENT_METADATA_URI: z.string().optional(),
  DEFAULT_VALIDATOR_AGENT_METADATA_URI: z.string().optional(),
});

export type Env = z.infer<typeof baseSchema>;

function refineEnv(data: Env): Env {
  if (data.AI_PROVIDER === "openai" && !data.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY is required when AI_PROVIDER=openai");
  }
  if (data.PAYMENT_PROVIDER === "x402") {
    if (!data.X402_RECEIVER_ADDRESS) {
      throw new Error("X402_RECEIVER_ADDRESS is required when PAYMENT_PROVIDER=x402");
    }
  }
  if (data.BLOCKCHAIN_PROVIDER === "evm") {
    if (!data.RPC_URL) throw new Error("RPC_URL is required when BLOCKCHAIN_PROVIDER=evm");
    if (data.CHAIN_ID == null) throw new Error("CHAIN_ID is required when BLOCKCHAIN_PROVIDER=evm");
    if (!data.PRIVATE_KEY) throw new Error("PRIVATE_KEY is required when BLOCKCHAIN_PROVIDER=evm");
    if (!data.AGENT_REGISTRY_ADDRESS)
      throw new Error("AGENT_REGISTRY_ADDRESS is required when BLOCKCHAIN_PROVIDER=evm");
    if (!data.REPUTATION_REGISTRY_ADDRESS)
      throw new Error("REPUTATION_REGISTRY_ADDRESS is required when BLOCKCHAIN_PROVIDER=evm");
    if (!data.VALIDATION_REGISTRY_ADDRESS)
      throw new Error("VALIDATION_REGISTRY_ADDRESS is required when BLOCKCHAIN_PROVIDER=evm");
    if (!data.SETTLEMENT_REGISTRY_ADDRESS)
      throw new Error("SETTLEMENT_REGISTRY_ADDRESS is required when BLOCKCHAIN_PROVIDER=evm");
  }
  return data;
}

export function loadEnv(): Env {
  const parsed = baseSchema.safeParse(process.env);
  if (!parsed.success) {
    const msg = parsed.error.flatten().fieldErrors;
    throw new Error(`Invalid environment: ${JSON.stringify(msg)}`);
  }
  return refineEnv(parsed.data);
}
