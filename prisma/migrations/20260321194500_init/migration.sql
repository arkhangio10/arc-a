-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "EncounterStatus" AS ENUM ('draft', 'submitted', 'analyzed', 'payment_required', 'finalized', 'validated', 'failed');

-- CreateEnum
CREATE TYPE "ClaimStatus" AS ENUM ('draft', 'payment_required', 'ready_for_finalization', 'finalized', 'validation_pending', 'validated', 'rejected', 'failed');

-- CreateEnum
CREATE TYPE "ClaimPaymentStatus" AS ENUM ('pending', 'payment_required', 'paid', 'failed');

-- CreateEnum
CREATE TYPE "ClaimValidationStatus" AS ENUM ('pending', 'approved', 'rejected', 'needs_review');

-- CreateEnum
CREATE TYPE "ClaimOnchainStatus" AS ENUM ('pending', 'recorded', 'failed');

-- CreateEnum
CREATE TYPE "PaymentRecordStatus" AS ENUM ('pending', 'payment_required', 'paid', 'failed', 'refunded');

-- CreateEnum
CREATE TYPE "CodeType" AS ENUM ('CPT', 'ICD10');

-- CreateEnum
CREATE TYPE "ValidationEventStatus" AS ENUM ('pending', 'approved', 'rejected', 'needs_review');

-- CreateTable
CREATE TABLE "Provider" (
    "provider_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "organization_name" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "wallet_address" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Provider_pkey" PRIMARY KEY ("provider_id")
);

-- CreateTable
CREATE TABLE "Facility" (
    "facility_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "organization_type" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Facility_pkey" PRIMARY KEY ("facility_id")
);

-- CreateTable
CREATE TABLE "Encounter" (
    "encounter_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "facility_id" TEXT NOT NULL,
    "patient_hash" TEXT NOT NULL,
    "visit_type" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "encounter_note" TEXT NOT NULL,
    "attachments_json" JSONB NOT NULL DEFAULT '[]',
    "status" "EncounterStatus" NOT NULL DEFAULT 'draft',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Encounter_pkey" PRIMARY KEY ("encounter_id")
);

-- CreateTable
CREATE TABLE "AgentProfile" (
    "agent_id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL,
    "specialty" TEXT NOT NULL,
    "metadata_json" JSONB NOT NULL DEFAULT '{}',
    "total_jobs" INTEGER NOT NULL DEFAULT 0,
    "successful_validations" INTEGER NOT NULL DEFAULT 0,
    "reputation_score" INTEGER NOT NULL DEFAULT 0,
    "last_updated" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentProfile_pkey" PRIMARY KEY ("agent_id")
);

-- CreateTable
CREATE TABLE "Claim" (
    "claim_id" TEXT NOT NULL,
    "encounter_id" TEXT NOT NULL,
    "coder_agent_id" TEXT NOT NULL,
    "status" "ClaimStatus" NOT NULL DEFAULT 'draft',
    "denial_risk_score" DOUBLE PRECISION NOT NULL,
    "denial_risk_label" TEXT NOT NULL,
    "estimated_charge_usd" DECIMAL(12,2) NOT NULL,
    "requires_payment" BOOLEAN NOT NULL DEFAULT true,
    "payment_status" "ClaimPaymentStatus" NOT NULL DEFAULT 'pending',
    "validation_status" "ClaimValidationStatus" NOT NULL DEFAULT 'pending',
    "onchain_status" "ClaimOnchainStatus" NOT NULL DEFAULT 'pending',
    "tx_hash" TEXT,
    "claim_packet_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Claim_pkey" PRIMARY KEY ("claim_id")
);

-- CreateTable
CREATE TABLE "ClaimCodeCandidate" (
    "id" TEXT NOT NULL,
    "claim_id" TEXT NOT NULL,
    "code_type" "CodeType" NOT NULL,
    "code" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "justification" TEXT NOT NULL,
    "rank" INTEGER NOT NULL,

    CONSTRAINT "ClaimCodeCandidate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PaymentRecord" (
    "payment_id" TEXT NOT NULL,
    "claim_id" TEXT NOT NULL,
    "provider_name" TEXT NOT NULL,
    "provider_payment_reference" TEXT NOT NULL,
    "amount_usd" DECIMAL(12,2) NOT NULL,
    "amount_asset" TEXT,
    "asset_symbol" TEXT,
    "network" TEXT,
    "status" "PaymentRecordStatus" NOT NULL DEFAULT 'pending',
    "raw_request_json" JSONB,
    "raw_response_json" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PaymentRecord_pkey" PRIMARY KEY ("payment_id")
);

-- CreateTable
CREATE TABLE "ValidationEvent" (
    "validation_event_id" TEXT NOT NULL,
    "claim_id" TEXT NOT NULL,
    "validator_id" TEXT NOT NULL,
    "validation_status" "ValidationEventStatus" NOT NULL,
    "validation_score" DOUBLE PRECISION,
    "comments" TEXT,
    "tx_hash" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ValidationEvent_pkey" PRIMARY KEY ("validation_event_id")
);

-- CreateTable
CREATE TABLE "AgentReputationEvent" (
    "reputation_event_id" TEXT NOT NULL,
    "agent_id" TEXT NOT NULL,
    "claim_id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "delta" INTEGER NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AgentReputationEvent_pkey" PRIMARY KEY ("reputation_event_id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "audit_log_id" TEXT NOT NULL,
    "entity_type" TEXT NOT NULL,
    "entity_id" TEXT NOT NULL,
    "event_name" TEXT NOT NULL,
    "payload_json" JSONB NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("audit_log_id")
);

-- CreateIndex
CREATE INDEX "Encounter_provider_id_idx" ON "Encounter"("provider_id");

-- CreateIndex
CREATE INDEX "Encounter_status_idx" ON "Encounter"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Claim_encounter_id_key" ON "Claim"("encounter_id");

-- CreateIndex
CREATE INDEX "Claim_status_idx" ON "Claim"("status");

-- CreateIndex
CREATE INDEX "Claim_coder_agent_id_idx" ON "Claim"("coder_agent_id");

-- CreateIndex
CREATE INDEX "ClaimCodeCandidate_claim_id_idx" ON "ClaimCodeCandidate"("claim_id");

-- CreateIndex
CREATE INDEX "PaymentRecord_claim_id_idx" ON "PaymentRecord"("claim_id");

-- CreateIndex
CREATE INDEX "PaymentRecord_status_idx" ON "PaymentRecord"("status");

-- CreateIndex
CREATE INDEX "ValidationEvent_claim_id_idx" ON "ValidationEvent"("claim_id");

-- CreateIndex
CREATE INDEX "AgentReputationEvent_agent_id_idx" ON "AgentReputationEvent"("agent_id");

-- CreateIndex
CREATE INDEX "AgentReputationEvent_claim_id_idx" ON "AgentReputationEvent"("claim_id");

-- CreateIndex
CREATE INDEX "AuditLog_entity_type_entity_id_idx" ON "AuditLog"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "AuditLog_created_at_idx" ON "AuditLog"("created_at");

-- AddForeignKey
ALTER TABLE "Encounter" ADD CONSTRAINT "Encounter_provider_id_fkey" FOREIGN KEY ("provider_id") REFERENCES "Provider"("provider_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Encounter" ADD CONSTRAINT "Encounter_facility_id_fkey" FOREIGN KEY ("facility_id") REFERENCES "Facility"("facility_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_encounter_id_fkey" FOREIGN KEY ("encounter_id") REFERENCES "Encounter"("encounter_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Claim" ADD CONSTRAINT "Claim_coder_agent_id_fkey" FOREIGN KEY ("coder_agent_id") REFERENCES "AgentProfile"("agent_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClaimCodeCandidate" ADD CONSTRAINT "ClaimCodeCandidate_claim_id_fkey" FOREIGN KEY ("claim_id") REFERENCES "Claim"("claim_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PaymentRecord" ADD CONSTRAINT "PaymentRecord_claim_id_fkey" FOREIGN KEY ("claim_id") REFERENCES "Claim"("claim_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ValidationEvent" ADD CONSTRAINT "ValidationEvent_claim_id_fkey" FOREIGN KEY ("claim_id") REFERENCES "Claim"("claim_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentReputationEvent" ADD CONSTRAINT "AgentReputationEvent_agent_id_fkey" FOREIGN KEY ("agent_id") REFERENCES "AgentProfile"("agent_id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AgentReputationEvent" ADD CONSTRAINT "AgentReputationEvent_claim_id_fkey" FOREIGN KEY ("claim_id") REFERENCES "Claim"("claim_id") ON DELETE CASCADE ON UPDATE CASCADE;
