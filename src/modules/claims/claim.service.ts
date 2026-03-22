import {
  ClaimOnchainStatus,
  ClaimPaymentStatus,
  ClaimStatus,
  ClaimValidationStatus,
  EncounterStatus,
  PaymentRecordStatus,
  PrismaClient,
} from "@prisma/client";
import { keccak256, stringToBytes } from "viem";
import type { Env } from "../../config/env.js";
import { AppError } from "../../lib/errors.js";
import type { AuditService } from "../audit/audit.service.js";
import type { PaymentProvider } from "../payments/payment.provider.js";
import type { BlockchainService } from "../blockchain/blockchain.service.js";
import type { ValidationService } from "../validation/validation.service.js";
import { buildExplorerUrl, resolveNetworkMetadata } from "../blockchain/network-metadata.js";

export type FinalizePaymentRequired = {
  kind: "payment_required";
  status: "payment_required";
  claim_id: string;
  payment_request: {
    scheme: string;
    network: string;
    asset: string;
    price_usd: string;
    pay_to: string;
  };
  message: string;
  chain_id: number | null;
  chain_name: string;
};

export type FinalizeSuccess = {
  kind: "finalized";
  claim_id: string;
  encounter_id: string;
  payment_status: "paid";
  chain_id: number | null;
  chain_name: string;
  validation_status: string;
  onchain_status: string;
  tx_hash: string | null;
  tx_explorer_url: string | null;
  onchain_warning?: {
    code: string;
    message: string;
    detail?: string;
  } | null;
  claim_packet_url: string;
  audit_log: { step: string; timestamp: string }[];
  validation?: {
    claim_id: string;
    validator_id: string;
    validation_status: string;
    validation_score: number;
    comments: string;
    reputation_delta: number;
    tx_hash: string | null;
    tx_explorer_url: string | null;
    chain_id: number | null;
    chain_name: string;
  };
};

export class ClaimService {
  constructor(
    private readonly prisma: PrismaClient,
    private readonly env: Env,
    private readonly audit: AuditService,
    private readonly payment: PaymentProvider,
    private readonly blockchain: BlockchainService,
    private readonly validation: ValidationService,
  ) {}

  private getNetworkMetadata() {
    return resolveNetworkMetadata(this.env);
  }

  private buildPacket(claimId: string, encounterId: string, claim: { claimPacketJson: unknown }) {
    return (
      (claim.claimPacketJson as object) ?? {
        version: "arc-a-demo-1",
        disclaimer: "Synthetic demo claim packet for hackathon review only.",
        claim_id: claimId,
        encounter_id: encounterId,
        generated_at: new Date().toISOString(),
      }
    );
  }

  private async auditTimeline(claimId: string) {
    const rows = await this.audit.listForEntity("claim", claimId);
    return rows.map((r) => ({
      step: r.eventName,
      timestamp: r.createdAt.toISOString(),
    }));
  }

  async getClaim(claimId: string) {
    const claim = await this.prisma.claim.findUnique({
      where: { claimId },
      include: {
        encounter: true,
        codeCandidates: { orderBy: [{ codeType: "asc" }, { rank: "asc" }] },
        validations: { orderBy: { createdAt: "desc" }, take: 5 },
        payments: { orderBy: { createdAt: "desc" }, take: 5 },
      },
    });
    if (!claim) throw new AppError("CLAIM_NOT_FOUND", "Claim not found", 404);
    return claim;
  }

  async downloadPacket(claimId: string) {
    const claim = await this.prisma.claim.findUnique({ where: { claimId } });
    if (!claim) throw new AppError("CLAIM_NOT_FOUND", "Claim not found", 404);
    if (claim.paymentStatus !== ClaimPaymentStatus.paid) {
      throw new AppError("FORBIDDEN", "Claim package available after payment is confirmed", 403);
    }
    if (!claim.claimPacketJson) {
      throw new AppError("BAD_STATE", "Claim packet not finalized yet", 400);
    }
    return claim.claimPacketJson;
  }

  async finalizeClaim(claimId: string): Promise<FinalizePaymentRequired | FinalizeSuccess> {
    const network = this.getNetworkMetadata();
    const claim = await this.prisma.claim.findUnique({
      where: { claimId },
      include: { encounter: true },
    });
    if (!claim) throw new AppError("CLAIM_NOT_FOUND", "Claim not found", 404);

    if (claim.paymentStatus === ClaimPaymentStatus.paid && claim.claimPacketJson) {
      const audit_log = await this.auditTimeline(claimId);
      const lastVal = await this.prisma.validationEvent.findFirst({
        where: { claimId },
        orderBy: { createdAt: "desc" },
      });
      return {
        kind: "finalized",
        claim_id: claimId,
        encounter_id: claim.encounterId,
        payment_status: "paid",
        chain_id: network.chainId,
        chain_name: network.chainName,
        validation_status: claim.validationStatus,
        onchain_status: claim.onchainStatus,
        tx_hash: claim.txHash,
        tx_explorer_url: buildExplorerUrl(network.txExplorerBaseUrl, claim.txHash),
        onchain_warning: null,
        claim_packet_url: `/api/claims/${claimId}/download`,
        audit_log,
        ...(lastVal
          ? {
              validation: {
                claim_id: claimId,
                validator_id: lastVal.validatorId,
                validation_status:
                  lastVal.validationStatus === "approved"
                    ? "approved"
                    : lastVal.validationStatus === "rejected"
                      ? "rejected"
                      : "needs_review",
                validation_score: lastVal.validationScore ?? 0,
                comments: lastVal.comments ?? "",
                reputation_delta: 0,
                tx_hash: lastVal.txHash,
                tx_explorer_url: buildExplorerUrl(network.txExplorerBaseUrl, lastVal.txHash),
                chain_id: network.chainId,
                chain_name: network.chainName,
              },
            }
          : {}),
      };
    }

    const allowedStatuses: ClaimStatus[] = [ClaimStatus.payment_required, ClaimStatus.ready_for_finalization];
    if (!allowedStatuses.includes(claim.status)) {
      throw new AppError("BAD_STATE", "Claim is not ready for finalization", 400);
    }

    const price = this.env.FINALIZE_PRICE_USD;
    const verification = await this.payment.verifyPayment({ claimId, amountUsd: price });

    if (verification.status !== "paid") {
      const { challenge, raw } = await this.payment.createPaymentChallenge({
        claimId,
        amountUsd: price,
      });

      await this.prisma.paymentRecord.create({
        data: {
          claimId,
          providerName: this.env.PAYMENT_PROVIDER,
          providerPaymentReference: verification.providerPaymentReference ?? `req_${claimId}`,
          amountUsd: price,
          amountAsset: challenge.price_usd,
          assetSymbol: challenge.asset,
          network: challenge.network,
          status: PaymentRecordStatus.payment_required,
          rawRequestJson: { challenge },
          rawResponseJson: raw as object,
        },
      });

      await this.prisma.claim.update({
        where: { claimId },
        data: {
          paymentStatus: ClaimPaymentStatus.payment_required,
          status: ClaimStatus.payment_required,
        },
      });

      await this.audit.append("claim", claimId, "payment_challenge_created", {
        scheme: challenge.scheme,
        network: challenge.network,
      });

      return {
        kind: "payment_required",
        status: "payment_required",
        claim_id: claimId,
        payment_request: challenge,
        message: "Pay to unlock finalized claim package",
        chain_id: network.chainId,
        chain_name: network.chainName,
      };
    }

    const packet = this.buildPacket(claimId, claim.encounterId, {
      claimPacketJson: null,
    });

    const payloadHash = keccak256(stringToBytes(JSON.stringify(packet))) as `0x${string}`;

    await this.prisma.paymentRecord.create({
      data: {
        claimId,
        providerName: this.env.PAYMENT_PROVIDER,
        providerPaymentReference: verification.providerPaymentReference ?? `paid_${claimId}`,
        amountUsd: price,
        amountAsset: String(price),
        assetSymbol: this.env.X402_ASSET,
        network: this.env.X402_NETWORK,
        status: PaymentRecordStatus.paid,
        rawResponseJson: (verification.raw as object) ?? {},
      },
    });

    await this.prisma.claim.update({
      where: { claimId },
      data: {
        paymentStatus: ClaimPaymentStatus.paid,
        status: ClaimStatus.finalized,
        validationStatus: ClaimValidationStatus.pending,
        claimPacketJson: packet as object,
      },
    });

    await this.prisma.encounter.update({
      where: { encounterId: claim.encounterId },
      data: { status: EncounterStatus.finalized },
    });

    await this.audit.append("claim", claimId, "payment_confirmed", {
      provider_reference: verification.providerPaymentReference,
    });

    let txHash: string | null = null;
    let onchainStatus: ClaimOnchainStatus = ClaimOnchainStatus.recorded;
    let onchainWarning: FinalizeSuccess["onchain_warning"] = null;

    try {
      const res = await this.blockchain.recordClaimFinalized({
        claimId,
        encounterId: claim.encounterId,
        payloadHash,
      });
      txHash = res.txHash;
    } catch (e) {
      onchainStatus = ClaimOnchainStatus.failed;
      txHash = null;
      onchainWarning = {
        code: "BLOCKCHAIN_RECORD_FAILED",
        message: "Claim finalized off-chain; on-chain attestation failed (see audit log).",
        detail: e instanceof Error ? e.message : String(e),
      };
      await this.audit.append("claim", claimId, "blockchain_record_failed", {
        reason: e instanceof Error ? e.message : String(e),
      });
    }

    await this.prisma.claim.update({
      where: { claimId },
      data: {
        onchainStatus,
        txHash,
      },
    });

    const audit_log = await this.auditTimeline(claimId);

    let validation: FinalizeSuccess["validation"] | undefined;
    if (this.env.AUTO_VALIDATE_AFTER_FINALIZE) {
      const v = await this.validation.validateClaim(claimId);
      validation = {
        claim_id: v.claim_id,
        validator_id: v.validator_id,
        validation_status: v.validation_status,
        validation_score: v.validation_score,
        comments: v.comments,
        reputation_delta: v.reputation_delta,
        tx_hash: v.tx_hash,
        tx_explorer_url: v.tx_explorer_url,
        chain_id: v.chain_id,
        chain_name: v.chain_name,
      };
    }

    const refreshed = await this.prisma.claim.findUniqueOrThrow({ where: { claimId } });

    return {
      kind: "finalized",
      claim_id: claimId,
      encounter_id: claim.encounterId,
      payment_status: "paid",
      chain_id: network.chainId,
      chain_name: network.chainName,
      validation_status: refreshed.validationStatus,
      onchain_status: refreshed.onchainStatus,
      tx_hash: refreshed.txHash,
      tx_explorer_url: buildExplorerUrl(network.txExplorerBaseUrl, refreshed.txHash),
      onchain_warning: onchainWarning,
      claim_packet_url: `/api/claims/${claimId}/download`,
      audit_log,
      ...(validation ? { validation } : {}),
    };
  }
}
