import {
  ClaimStatus,
  ClaimValidationStatus,
  EncounterStatus,
  PrismaClient,
  ValidationEventStatus,
} from "@prisma/client";
import type { Env } from "../../config/env.js";
import { AppError } from "../../lib/errors.js";
import type { AuditService } from "../audit/audit.service.js";
import type { ValidationAIService } from "../ai/validation-ai.service.js";
import type { BlockchainService } from "../blockchain/blockchain.service.js";
import { buildExplorerUrl, resolveNetworkMetadata } from "../blockchain/network-metadata.js";

export type ValidationRunResult = {
  claim_id: string;
  validator_id: string;
  validation_status: "approved" | "rejected" | "needs_review";
  validation_score: number;
  comments: string;
  reputation_delta: number;
  tx_hash: string | null;
  tx_explorer_url: string | null;
  chain_id: number | null;
  chain_name: string;
};

export class ValidationService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly env: Env,
    private readonly audit: AuditService,
    private readonly blockchain: BlockchainService,
    private readonly validationAi: ValidationAIService,
  ) {}

  private getNetworkMetadata() {
    return resolveNetworkMetadata(this.env);
  }

  async validateClaim(claimId: string): Promise<ValidationRunResult> {
    const network = this.getNetworkMetadata();
    const existingEvent = await this.prisma.validationEvent.findFirst({
      where: { claimId },
      orderBy: { createdAt: "desc" },
    });
    if (existingEvent) {
      return {
        claim_id: claimId,
        validator_id: existingEvent.validatorId,
        validation_status:
          existingEvent.validationStatus === ValidationEventStatus.approved
            ? "approved"
            : existingEvent.validationStatus === ValidationEventStatus.rejected
              ? "rejected"
              : "needs_review",
        validation_score: existingEvent.validationScore ?? 0,
        comments: existingEvent.comments ?? "",
        reputation_delta: 0,
        tx_hash: existingEvent.txHash,
        tx_explorer_url: buildExplorerUrl(network.txExplorerBaseUrl, existingEvent.txHash),
        chain_id: network.chainId,
        chain_name: network.chainName,
      };
    }

    const claim = await this.prisma.claim.findUnique({
      where: { claimId },
      include: {
        encounter: true,
        codeCandidates: true,
      },
    });
    if (!claim) throw new AppError("CLAIM_NOT_FOUND", "Claim not found", 404);

    if (claim.status !== ClaimStatus.finalized) {
      throw new AppError("BAD_STATE", "Validation requires a finalized claim", 400);
    }

    const cpt = claim.codeCandidates.filter((c) => c.codeType === "CPT");
    const icd = claim.codeCandidates.filter((c) => c.codeType === "ICD10");

    const reasons: string[] = [];
    if (cpt.length === 0) reasons.push("missing CPT code candidate");
    if (icd.length === 0) reasons.push("missing ICD-10 code candidate");
    if (Number(claim.estimatedChargeUsd) <= 0) reasons.push("estimated_charge_usd must be > 0");
    if (claim.denialRiskScore < 0 || claim.denialRiskScore > 1) {
      reasons.push("denial_risk_score must be between 0 and 1");
    }

    const deterministicOk = reasons.length === 0;

    const score = deterministicOk ? 0.93 : 0.2;
    let comments = deterministicOk
      ? "Deterministic checks passed (demo)."
      : `Deterministic checks failed: ${reasons.join("; ")}`;

    if (deterministicOk) {
      const aiComments = await this.validationAi.commentsForValidation({
        encounterNote: claim.encounter.encounterNote,
        claimJson: {
          claim_id: claimId,
          denial_risk_score: claim.denialRiskScore,
          codes: claim.codeCandidates,
        },
      });
      comments = `${comments} ${aiComments}`;
    }

    const validationStatus: ValidationEventStatus = deterministicOk
      ? ValidationEventStatus.approved
      : ValidationEventStatus.rejected;

    const claimValidationStatus: ClaimValidationStatus = deterministicOk
      ? ClaimValidationStatus.approved
      : ClaimValidationStatus.rejected;

    const claimNextStatus: ClaimStatus = deterministicOk ? ClaimStatus.validated : ClaimStatus.rejected;

    let txHash: string | null = null;
    try {
      const { txHash: h } = await this.blockchain.recordValidation({
        claimId,
        validatorId: this.env.DEFAULT_VALIDATOR_AGENT_ID,
        validationScore: score,
        approved: deterministicOk,
      });
      txHash = h;
    } catch {
      txHash = null;
      await this.audit.append("claim", claimId, "blockchain_validation_failed", {
        reason: "recordValidation failed",
      });
    }

    await this.prisma.validationEvent.create({
      data: {
        claimId,
        validatorId: this.env.DEFAULT_VALIDATOR_AGENT_ID,
        validationStatus,
        validationScore: score,
        comments,
        txHash,
      },
    });

    await this.prisma.claim.update({
      where: { claimId },
      data: {
        status: claimNextStatus,
        validationStatus: claimValidationStatus,
      },
    });

    await this.prisma.encounter.update({
      where: { encounterId: claim.encounterId },
      data: {
        status: deterministicOk ? EncounterStatus.validated : EncounterStatus.failed,
      },
    });

    const repDelta = deterministicOk ? 4 : -2;
    if (deterministicOk) {
      try {
        const repTx = await this.blockchain.recordReputationEvent({
          agentId: claim.coderAgentId,
          claimId,
          delta: repDelta,
        });
        await this.prisma.agentReputationEvent.create({
          data: {
            agentId: claim.coderAgentId,
            claimId,
            source: "validation",
            delta: repDelta,
            reason: "Approved validation (demo)",
          },
        });
        await this.prisma.agentProfile.update({
          where: { agentId: claim.coderAgentId },
          data: {
            successfulValidations: { increment: 1 },
            reputationScore: { increment: repDelta },
            lastUpdated: new Date(),
          },
        });
        await this.audit.append("claim", claimId, "reputation_recorded", {
          tx_hash: repTx.txHash,
          delta: repDelta,
        });
      } catch {
        await this.audit.append("claim", claimId, "reputation_onchain_failed", {});
      }
    }

    await this.audit.append("claim", claimId, "validation_completed", {
      validation_status: validationStatus,
      validation_score: score,
    });

    return {
      claim_id: claimId,
      validator_id: this.env.DEFAULT_VALIDATOR_AGENT_ID,
      validation_status: deterministicOk ? "approved" : "rejected",
      validation_score: score,
      comments,
      reputation_delta: repDelta,
      tx_hash: txHash,
      tx_explorer_url: buildExplorerUrl(network.txExplorerBaseUrl, txHash),
      chain_id: network.chainId,
      chain_name: network.chainName,
    };
  }
}
