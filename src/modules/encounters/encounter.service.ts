import {
  ClaimPaymentStatus,
  ClaimStatus,
  ClaimValidationStatus,
  ClaimOnchainStatus,
  CodeType,
  EncounterStatus,
  Prisma,
  PrismaClient,
} from "@prisma/client";
import type { Env } from "../../config/env.js";
import { AppError } from "../../lib/errors.js";
import type { AuditService } from "../audit/audit.service.js";
import type { AnalysisService } from "../ai/analysis.service.js";
import type { CreateEncounterBody } from "./encounter.schema.js";

function claimMoneyUsd(value: number): Prisma.Decimal {
  const n = Number.isFinite(value) ? Math.min(9999999999.99, Math.max(0, value)) : 0;
  return new Prisma.Decimal(n.toFixed(2));
}

export class EncounterService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly env: Env,
    private readonly analysis: AnalysisService,
    private readonly audit: AuditService,
  ) {}

  async createEncounter(body: CreateEncounterBody) {
    const provider = await this.prisma.provider.findUnique({ where: { providerId: body.provider_id } });
    if (!provider) throw new AppError("NOT_FOUND", "Provider not found", 404);

    const facility = await this.prisma.facility.findUnique({ where: { facilityId: body.facility_id } });
    if (!facility) throw new AppError("NOT_FOUND", "Facility not found", 404);

    const enc = await this.prisma.encounter.create({
      data: {
        providerId: body.provider_id,
        facilityId: body.facility_id,
        patientHash: body.patient_hash,
        visitType: body.visit_type,
        specialty: body.specialty,
        encounterNote: body.encounter_note,
        attachmentsJson: body.attachments as Prisma.InputJsonValue,
        status: EncounterStatus.draft,
      },
    });

    await this.audit.append("encounter", enc.encounterId, "encounter_created", {
      previous_status: null,
      next_status: EncounterStatus.draft,
    });

    return enc;
  }

  async analyzeEncounter(encounterId: string) {
    const encounter = await this.prisma.encounter.findUnique({ where: { encounterId } });
    if (!encounter) throw new AppError("ENCOUNTER_NOT_FOUND", "Encounter not found", 404);
    if (!encounter.encounterNote?.trim()) {
      throw new AppError("BAD_STATE", "Encounter note is required for analysis", 400);
    }

    const ai = await this.analysis.analyzeEncounterNote(
      encounter.encounterNote,
      encounter.specialty,
      encounter.visitType,
    );

    /** Claim FK requires this row; DBs migrated without `pnpm prisma:seed` often lack agents. */
    await this.ensureDefaultCoderAgent();

    const claimStatus: ClaimStatus = ai.requires_payment
      ? ClaimStatus.payment_required
      : ClaimStatus.ready_for_finalization;

    const existing = await this.prisma.claim.findUnique({ where: { encounterId } });

    let claimId: string;
    let createdNew = false;

    if (existing) {
      claimId = existing.claimId;
    } else {
      createdNew = true;
      const created = await this.prisma.$transaction(async (tx) => {
        const c = await tx.claim.create({
          data: {
            encounterId,
            coderAgentId: this.env.DEFAULT_CODER_AGENT_ID,
            status: claimStatus,
            denialRiskScore: ai.denial_risk_score,
            denialRiskLabel: ai.denial_risk_label,
            estimatedChargeUsd: claimMoneyUsd(ai.estimated_charge_usd),
            requiresPayment: ai.requires_payment,
            paymentStatus: ai.requires_payment ? ClaimPaymentStatus.pending : ClaimPaymentStatus.paid,
            validationStatus: ClaimValidationStatus.pending,
            onchainStatus: ClaimOnchainStatus.pending,
          },
        });
        await tx.agentProfile.update({
          where: { agentId: this.env.DEFAULT_CODER_AGENT_ID },
          data: { totalJobs: { increment: 1 }, lastUpdated: new Date() },
        });
        return c;
      });
      claimId = created.claimId;
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.claimCodeCandidate.deleteMany({ where: { claimId } });
      let rank = 1;
      for (const c of ai.cpt_codes) {
        await tx.claimCodeCandidate.create({
          data: {
            claimId,
            codeType: CodeType.CPT,
            code: c.code,
            description: c.description,
            confidence: c.confidence,
            justification: c.justification,
            rank: rank++,
          },
        });
      }
      rank = 1;
      for (const c of ai.icd10_codes) {
        await tx.claimCodeCandidate.create({
          data: {
            claimId,
            codeType: CodeType.ICD10,
            code: c.code,
            description: c.description,
            confidence: c.confidence,
            justification: c.justification,
            rank: rank++,
          },
        });
      }

      await tx.claim.update({
        where: { claimId },
        data: {
          status: claimStatus,
          denialRiskScore: ai.denial_risk_score,
          denialRiskLabel: ai.denial_risk_label,
          estimatedChargeUsd: claimMoneyUsd(ai.estimated_charge_usd),
          requiresPayment: ai.requires_payment,
          paymentStatus: ai.requires_payment ? ClaimPaymentStatus.pending : ClaimPaymentStatus.paid,
          coderAgentId: this.env.DEFAULT_CODER_AGENT_ID,
        },
      });

      await tx.encounter.update({
        where: { encounterId },
        data: { status: EncounterStatus.analyzed },
      });
    });

    if (createdNew === false) {
      await this.prisma.agentProfile.update({
        where: { agentId: this.env.DEFAULT_CODER_AGENT_ID },
        data: { lastUpdated: new Date() },
      });
    }

    await this.audit.append("encounter", encounterId, "encounter_analyzed", {
      previous_status: encounter.status,
      next_status: EncounterStatus.analyzed,
      claim_id: claimId,
    });
    await this.audit.append("claim", claimId, "coding_completed", {
      denial_risk_label: ai.denial_risk_label,
      estimated_charge_usd: ai.estimated_charge_usd,
    });

    return { encounterId, claimId, ai };
  }

  private async ensureDefaultCoderAgent(): Promise<void> {
    const agentId = this.env.DEFAULT_CODER_AGENT_ID;
    await this.prisma.agentProfile.upsert({
      where: { agentId },
      create: {
        agentId,
        name: "ARC-A Coder Agent",
        role: "coder",
        specialty: "general",
        metadataJson: {},
      },
      update: {},
    });
  }
}
