import {
  PrismaClient,
  EncounterStatus,
  ClaimStatus,
  ClaimPaymentStatus,
  ClaimValidationStatus,
  ClaimOnchainStatus,
  CodeType,
  ValidationEventStatus,
  PaymentRecordStatus,
} from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  await prisma.auditLog.deleteMany();
  await prisma.agentReputationEvent.deleteMany();
  await prisma.validationEvent.deleteMany();
  await prisma.paymentRecord.deleteMany();
  await prisma.claimCodeCandidate.deleteMany();
  await prisma.claim.deleteMany();
  await prisma.encounter.deleteMany();
  await prisma.agentProfile.deleteMany();
  await prisma.facility.deleteMany();
  await prisma.provider.deleteMany();

  await prisma.provider.create({
    data: {
      providerId: "prov_001",
      name: "Dr. Demo Provider",
      organizationName: "ARC-A Demo Clinic",
      specialty: "cardiology",
      walletAddress: "0x1111111111111111111111111111111111111111",
    },
  });

  await prisma.facility.create({
    data: {
      facilityId: "fac_001",
      name: "Demo Outpatient Center",
      location: "Demo City, USA",
      organizationType: "outpatient",
    },
  });

  await prisma.agentProfile.createMany({
    data: [
      {
        agentId: "agent_001",
        name: "Coder Agent Alpha",
        role: "coder",
        specialty: "cardiology",
        metadataJson: { model: "mock" },
        totalJobs: 12,
        successfulValidations: 10,
        reputationScore: 88,
      },
      {
        agentId: "val_001",
        name: "Validator Agent",
        role: "validator",
        specialty: "general",
        metadataJson: {},
        totalJobs: 40,
        successfulValidations: 38,
        reputationScore: 95,
      },
    ],
  });

  await prisma.encounter.createMany({
    data: [
      {
        encounterId: "enc_001",
        providerId: "prov_001",
        facilityId: "fac_001",
        patientHash: "0xabc123",
        visitType: "outpatient_followup",
        specialty: "cardiology",
        encounterNote: "Synthetic demo note: follow-up for hypertension management.",
        attachmentsJson: [],
        status: EncounterStatus.analyzed,
      },
      {
        encounterId: "enc_002",
        providerId: "prov_001",
        facilityId: "fac_001",
        patientHash: "0xdef456",
        visitType: "new_patient",
        specialty: "cardiology",
        encounterNote: "Synthetic demo note: new patient intake, routine screening.",
        attachmentsJson: [],
        status: EncounterStatus.draft,
      },
      {
        encounterId: "enc_003",
        providerId: "prov_001",
        facilityId: "fac_001",
        patientHash: "0x789aaa",
        visitType: "telehealth",
        specialty: "cardiology",
        encounterNote: "Synthetic demo telehealth visit for medication review.",
        attachmentsJson: [],
        status: EncounterStatus.validated,
      },
    ],
  });

  await prisma.claim.createMany({
    data: [
      {
        claimId: "clm_001",
        encounterId: "enc_001",
        coderAgentId: "agent_001",
        status: ClaimStatus.payment_required,
        denialRiskScore: 0.18,
        denialRiskLabel: "low",
        estimatedChargeUsd: 120,
        requiresPayment: true,
        paymentStatus: ClaimPaymentStatus.pending,
        validationStatus: ClaimValidationStatus.pending,
        onchainStatus: ClaimOnchainStatus.pending,
        txHash: null,
        claimPacketJson: null,
      },
      {
        claimId: "clm_002",
        encounterId: "enc_003",
        coderAgentId: "agent_001",
        status: ClaimStatus.validated,
        denialRiskScore: 0.22,
        denialRiskLabel: "low",
        estimatedChargeUsd: 95,
        requiresPayment: true,
        paymentStatus: ClaimPaymentStatus.paid,
        validationStatus: ClaimValidationStatus.approved,
        onchainStatus: ClaimOnchainStatus.recorded,
        txHash: "0xseeded00000000000000000000000000000000000000000000000000000001",
        claimPacketJson: {
          version: "demo-1",
          claim_id: "clm_002",
          message: "Synthetic demo claim packet for dashboard seed.",
        },
      },
    ],
  });

  await prisma.claimCodeCandidate.createMany({
    data: [
      {
        claimId: "clm_001",
        codeType: CodeType.CPT,
        code: "99214",
        description: "Office visit, established patient (demo)",
        confidence: 0.91,
        justification: "Mock recommendation for review — moderate complexity suggested.",
        rank: 1,
      },
      {
        claimId: "clm_001",
        codeType: CodeType.ICD10,
        code: "I10",
        description: "Essential hypertension (demo)",
        confidence: 0.95,
        justification: "Mock recommendation for review — diagnosis stated in synthetic note.",
        rank: 1,
      },
      {
        claimId: "clm_002",
        codeType: CodeType.CPT,
        code: "99213",
        description: "Office visit (demo)",
        confidence: 0.88,
        justification: "Demo estimate — suggested for review.",
        rank: 1,
      },
    ],
  });

  await prisma.validationEvent.create({
    data: {
      claimId: "clm_002",
      validatorId: "val_001",
      validationStatus: ValidationEventStatus.approved,
      validationScore: 0.93,
      comments: "Deterministic checks passed; demo validation summary.",
      txHash: "0xseeded00000000000000000000000000000000000000000000000000000002",
    },
  });

  await prisma.paymentRecord.create({
    data: {
      claimId: "clm_002",
      providerName: "mock",
      providerPaymentReference: "pay_seed_001",
      amountUsd: 0.1,
      amountAsset: "0.1",
      assetSymbol: "USDC",
      network: "eip155:43113",
      status: PaymentRecordStatus.paid,
      rawRequestJson: { demo: true },
      rawResponseJson: { paid: true },
    },
  });

  await prisma.auditLog.createMany({
    data: [
      {
        entityType: "encounter",
        entityId: "enc_001",
        eventName: "encounter_created",
        payloadJson: { status: "draft" },
      },
      {
        entityType: "claim",
        entityId: "clm_001",
        eventName: "coding_completed",
        payloadJson: { denial_risk_label: "low" },
      },
    ],
  });

  console.log("Seed completed.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
