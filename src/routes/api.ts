import type { FastifyInstance } from "fastify";
import { createEncounterBodySchema } from "../modules/encounters/encounter.schema.js";
import { registerAuditRoutes } from "../modules/audit/audit.route.js";
import type { AppContainer } from "../di/container.js";
import { isAppError } from "../lib/errors.js";
import { OpenAICompatibleProvider } from "../modules/ai/openai-compatible.provider.js";
import { buildExplorerUrl, resolveNetworkMetadata } from "../modules/blockchain/network-metadata.js";

export function registerApiRoutes(app: FastifyInstance, c: AppContainer) {
  registerAuditRoutes(app, c.auditService);
  const network = resolveNetworkMetadata(c.env);

  app.get("/api/network", async () => {
    return {
      blockchain_provider: c.env.BLOCKCHAIN_PROVIDER,
      payment_provider: c.env.PAYMENT_PROVIDER,
      chain_id: network.chainId,
      chain_name: network.chainName,
      rpc_url: c.env.BLOCKCHAIN_PROVIDER === "evm" ? c.env.RPC_URL : null,
      tx_explorer_base_url: network.txExplorerBaseUrl,
      address_explorer_base_url: network.addressExplorerBaseUrl,
      x402_network: c.env.X402_NETWORK,
      x402_asset: c.env.X402_ASSET,
      registries: {
        agent_registry_address: c.env.AGENT_REGISTRY_ADDRESS ?? null,
        settlement_registry_address: c.env.SETTLEMENT_REGISTRY_ADDRESS ?? null,
        validation_registry_address: c.env.VALIDATION_REGISTRY_ADDRESS ?? null,
        reputation_registry_address: c.env.REPUTATION_REGISTRY_ADDRESS ?? null,
      },
    };
  });

  /** GET — verify OpenAI API key (GET /v1/models). Mock provider returns without calling OpenAI. */
  app.get("/api/ai/status", async (_req, reply) => {
    if (c.env.AI_PROVIDER === "mock") {
      return {
        ai_provider: "mock",
        ok: true,
        message: "Using mock AI (no OpenAI API calls). Set AI_PROVIDER=openai to use a real key.",
      };
    }
    const provider = new OpenAICompatibleProvider(c.env);
    const result = await provider.verifyApiKey();
    if (!result.ok) {
      return reply.status(503).send({
        error: {
          code: "AI_ERROR",
          message: result.message,
        },
      });
    }
    return {
      ai_provider: "openai",
      ok: true,
      message: "API key accepted (OpenAI /v1/models).",
    };
  });

  app.post("/api/encounters", async (req, reply) => {
    const parsed = createEncounterBodySchema.safeParse(req.body);
    if (!parsed.success) {
      return reply.status(400).send({
        error: { code: "VALIDATION_ERROR", message: "Invalid body", details: parsed.error.flatten() },
      });
    }
    const enc = await c.encounterService.createEncounter(parsed.data);
    return reply.send({
      encounter_id: enc.encounterId,
      status: enc.status,
      created_at: enc.createdAt.toISOString(),
    });
  });

  app.post("/api/encounters/:encounterId/analyze", async (req, reply) => {
    const encounterId = (req.params as { encounterId: string }).encounterId;
    const { ai, claimId } = await c.encounterService.analyzeEncounter(encounterId);
    return reply.send({
      encounter_id: encounterId,
      claim_id: claimId,
      coder_agent_id: c.env.DEFAULT_CODER_AGENT_ID,
      cpt_codes: ai.cpt_codes.map((x) => ({
        code: x.code,
        description: x.description,
        confidence: x.confidence,
        justification: x.justification,
      })),
      icd10_codes: ai.icd10_codes.map((x) => ({
        code: x.code,
        description: x.description,
        confidence: x.confidence,
        justification: x.justification,
      })),
      denial_risk_score: ai.denial_risk_score,
      denial_risk_label: ai.denial_risk_label,
      estimated_charge_usd: ai.estimated_charge_usd,
      requires_payment: ai.requires_payment,
      status: ai.requires_payment ? "payment_required" : "ready_for_finalization",
    });
  });

  app.post("/api/claims/:claimId/finalize", async (req, reply) => {
    const claimId = (req.params as { claimId: string }).claimId;
    const result = await c.claimService.finalizeClaim(claimId);
    if (result.kind === "payment_required") {
      return reply.send(result);
    }
    return reply.send(result);
  });

  app.get("/api/claims/:claimId", async (req, reply) => {
    const claimId = (req.params as { claimId: string }).claimId;
    try {
      const claim = await c.claimService.getClaim(claimId);
      return reply.send({
        claim_id: claim.claimId,
        encounter_id: claim.encounterId,
        coder_agent_id: claim.coderAgentId,
        status: claim.status,
        denial_risk_score: claim.denialRiskScore,
        denial_risk_label: claim.denialRiskLabel,
        estimated_charge_usd: Number(claim.estimatedChargeUsd),
        requires_payment: claim.requiresPayment,
        payment_status: claim.paymentStatus,
        validation_status: claim.validationStatus,
        onchain_status: claim.onchainStatus,
        tx_hash: claim.txHash,
        tx_explorer_url: buildExplorerUrl(network.txExplorerBaseUrl, claim.txHash),
        chain_id: network.chainId,
        chain_name: network.chainName,
        codes: claim.codeCandidates.map((x) => ({
          code_type: x.codeType,
          code: x.code,
          description: x.description,
          confidence: x.confidence,
          justification: x.justification,
          rank: x.rank,
        })),
      });
    } catch (e) {
      if (isAppError(e) && e.code === "CLAIM_NOT_FOUND") {
        return reply.status(404).send(e.toJSON());
      }
      throw e;
    }
  });

  app.get("/api/claims/:claimId/download", async (req, reply) => {
    const claimId = (req.params as { claimId: string }).claimId;
    try {
      const packet = await c.claimService.downloadPacket(claimId);
      reply.header("Content-Type", "application/json; charset=utf-8");
      return reply.send(packet);
    } catch (e) {
      if (isAppError(e)) {
        return reply.status(e.statusCode).send(e.toJSON());
      }
      throw e;
    }
  });

  app.post("/api/claims/:claimId/validate", async (req, reply) => {
    const claimId = (req.params as { claimId: string }).claimId;
    const result = await c.validationService.validateClaim(claimId);
    return reply.send(result);
  });

  app.get("/api/agents/:agentId", async (req, reply) => {
    const agentId = (req.params as { agentId: string }).agentId;
    try {
      const agent = await c.agentService.getAgent(agentId);
      return reply.send({
        agent_id: agent.agentId,
        name: agent.name,
        role: agent.role,
        specialty: agent.specialty,
        metadata: agent.metadataJson,
        total_jobs: agent.totalJobs,
        successful_validations: agent.successfulValidations,
        reputation_score: agent.reputationScore,
        last_updated: agent.lastUpdated.toISOString(),
      });
    } catch (e) {
      if (isAppError(e) && e.code === "AGENT_NOT_FOUND") {
        return reply.status(404).send(e.toJSON());
      }
      throw e;
    }
  });

  app.get("/api/agents/:agentId/reputation", async (req, reply) => {
    const agentId = (req.params as { agentId: string }).agentId;
    try {
      const { agent, events } = await c.agentService.getReputation(agentId);
      return reply.send({
        agent_id: agent.agentId,
        reputation_score: agent.reputationScore,
        history: events.map((e) => ({
          reputation_event_id: e.reputationEventId,
          claim_id: e.claimId,
          source: e.source,
          delta: e.delta,
          reason: e.reason,
          created_at: e.createdAt.toISOString(),
        })),
      });
    } catch (e) {
      if (isAppError(e) && e.code === "AGENT_NOT_FOUND") {
        return reply.status(404).send(e.toJSON());
      }
      throw e;
    }
  });

  app.get("/api/agents/:agentId/onchain", async (req, reply) => {
    const agentId = (req.params as { agentId: string }).agentId;
    if (!c.blockchain.getAgentOnchainProfile) {
      return reply.status(501).send({
        error: {
          code: "ONCHAIN_AGENT_PROFILE_UNAVAILABLE",
          message: "Active blockchain provider does not expose on-chain agent lookups.",
        },
      });
    }
    return c.blockchain.getAgentOnchainProfile(agentId);
  });

  app.get("/api/dashboard/summary", async () => {
    return c.dashboardService.summary();
  });
}
