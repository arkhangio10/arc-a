import { PrismaClient } from "@prisma/client";
import { loadEnv } from "../config/env.js";
import { AuditRepository } from "../modules/audit/audit.repository.js";
import { AuditService } from "../modules/audit/audit.service.js";
import { AnalysisService } from "../modules/ai/analysis.service.js";
import { MockAIProvider } from "../modules/ai/mock-ai.provider.js";
import { OpenAICompatibleProvider } from "../modules/ai/openai-compatible.provider.js";
import { ValidationAIService } from "../modules/ai/validation-ai.service.js";
import { MockBlockchainService } from "../modules/blockchain/mock-blockchain.service.js";
import { EvmBlockchainService } from "../modules/blockchain/evm-blockchain.service.js";
import type { BlockchainService } from "../modules/blockchain/blockchain.service.js";
import { AgentService } from "../modules/agents/agent.service.js";
import { DashboardService } from "../modules/dashboard/dashboard.service.js";
import { EncounterService } from "../modules/encounters/encounter.service.js";
import { ClaimService } from "../modules/claims/claim.service.js";
import { MockPaymentProvider } from "../modules/payments/mock-payment.provider.js";
import { X402PaymentProvider } from "../modules/payments/x402-payment.provider.js";
import type { PaymentProvider } from "../modules/payments/payment.provider.js";
import { ValidationService } from "../modules/validation/validation.service.js";

export type AppContainer = {
  prisma: PrismaClient;
  env: ReturnType<typeof loadEnv>;
  auditService: AuditService;
  encounterService: EncounterService;
  claimService: ClaimService;
  validationService: ValidationService;
  agentService: AgentService;
  dashboardService: DashboardService;
  blockchain: BlockchainService;
};

export function buildContainer(): AppContainer {
  const env = loadEnv();
  const prisma = new PrismaClient();

  const auditRepo = new AuditRepository(prisma);
  const auditService = new AuditService(auditRepo);

  const aiProvider =
    env.AI_PROVIDER === "mock" ? new MockAIProvider() : new OpenAICompatibleProvider(env);
  const analysisService = new AnalysisService(aiProvider);
  const validationAi = new ValidationAIService(aiProvider);

  const payment: PaymentProvider =
    env.PAYMENT_PROVIDER === "mock" ? new MockPaymentProvider(env) : new X402PaymentProvider(env);

  const blockchain: BlockchainService =
    env.BLOCKCHAIN_PROVIDER === "mock" ? new MockBlockchainService() : new EvmBlockchainService(env);

  const validationService = new ValidationService(prisma, env, auditService, blockchain, validationAi);
  const claimService = new ClaimService(prisma, env, auditService, payment, blockchain, validationService);
  const encounterService = new EncounterService(prisma, env, analysisService, auditService);
  const agentService = new AgentService(prisma);
  const dashboardService = new DashboardService(prisma);

  return {
    prisma,
    env,
    auditService,
    encounterService,
    claimService,
    validationService,
    agentService,
    dashboardService,
    blockchain,
  };
}
