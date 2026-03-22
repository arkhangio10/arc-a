import { apiJson } from "./api";
import type { Claim, Encounter } from "@/types/arca";

const DEFAULT_PROVIDER = import.meta.env.VITE_DEFAULT_PROVIDER_ID ?? "prov_001";
const DEFAULT_FACILITY = import.meta.env.VITE_DEFAULT_FACILITY_ID ?? "fac_001";

export type AnalyzeApiResponse = {
  encounter_id: string;
  claim_id: string;
  coder_agent_id: string;
  cpt_codes: {
    code: string;
    description: string;
    confidence: number;
    justification: string;
  }[];
  icd10_codes: {
    code: string;
    description: string;
    confidence: number;
    justification: string;
  }[];
  denial_risk_score: number;
  denial_risk_label: string;
  estimated_charge_usd: number;
  requires_payment: boolean;
  status: string;
};

export type FinalizePaymentRequired = {
  kind?: "payment_required";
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

export type FinalizeFinalized = {
  kind?: "finalized";
  claim_id: string;
  encounter_id: string;
  payment_status: string;
  chain_id: number | null;
  chain_name: string;
  validation_status: string;
  onchain_status: string;
  tx_hash: string | null;
  tx_explorer_url: string | null;
  onchain_warning?: { code: string; message: string; detail?: string } | null;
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

export type NetworkConfig = {
  blockchain_provider: string;
  payment_provider: string;
  chain_id: number | null;
  chain_name: string;
  rpc_url: string | null;
  tx_explorer_base_url: string | null;
  address_explorer_base_url: string | null;
  x402_network: string;
  x402_asset: string;
  registries: {
    agent_registry_address: string | null;
    settlement_registry_address: string | null;
    validation_registry_address: string | null;
    reputation_registry_address: string | null;
  };
};

export type OnchainAgentResponse = {
  agentId: string;
  registryAddress: string;
  onchain: {
    agentAddress: string;
    metadataURI: string;
    updatedAt: number;
    exists: boolean;
  };
};

export function mapVisitTypeToApi(label: string): string {
  const m: Record<string, string> = {
    "Initial Consultation": "new_patient",
    "Follow-up": "outpatient_followup",
    "Annual Physical": "annual_physical",
    "Urgent Care": "urgent_care",
  };
  return m[label] ?? label.toLowerCase().replace(/\s+/g, "_");
}

export function mapSpecialtyToApi(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "_");
}

export async function createEncounterApi(input: {
  patient_hash: string;
  visit_type: string;
  specialty: string;
  encounter_note: string;
}): Promise<{ encounter_id: string; status: string; created_at: string }> {
  return apiJson("/api/encounters", {
    method: "POST",
    body: JSON.stringify({
      provider_id: DEFAULT_PROVIDER,
      facility_id: DEFAULT_FACILITY,
      patient_hash: input.patient_hash,
      visit_type: input.visit_type,
      specialty: input.specialty,
      encounter_note: input.encounter_note,
      attachments: [],
    }),
  });
}

export async function analyzeEncounterApi(encounterId: string): Promise<AnalyzeApiResponse> {
  return apiJson(`/api/encounters/${encodeURIComponent(encounterId)}/analyze`, {
    method: "POST",
  });
}

export async function finalizeClaimApi(claimId: string): Promise<FinalizePaymentRequired | FinalizeFinalized> {
  return apiJson(`/api/claims/${encodeURIComponent(claimId)}/finalize`, {
    method: "POST",
  });
}

export function mapAnalyzeToClaim(analyzed: AnalyzeApiResponse, encounter: Encounter): Claim {
  const justification_text = [
    ...analyzed.cpt_codes.map((c) => `[CPT ${c.code}] ${c.justification}`),
    ...analyzed.icd10_codes.map((c) => `[ICD-10 ${c.code}] ${c.justification}`),
  ].join("\n\n");

  return {
    claim_id: analyzed.claim_id,
    encounter_id: encounter.encounter_id,
    cpt_codes: analyzed.cpt_codes.map((c) => ({ code: c.code, description: c.description })),
    icd10_codes: analyzed.icd10_codes.map((c) => ({ code: c.code, description: c.description })),
    justification_text,
    denial_risk_score: Math.round(analyzed.denial_risk_score * 100),
    estimated_charge: analyzed.estimated_charge_usd,
    denial_risk_label: analyzed.denial_risk_label,
    requires_payment: analyzed.requires_payment,
  };
}

export type DashboardSummary = {
  total_encounters: number;
  total_claims: number;
  paid_claims: number;
  pending_validations: number;
  avg_denial_risk: number;
  top_agents: { agent_id: string; name: string; reputation_score: number; total_jobs: number }[];
  recent_events: {
    entity_type: string;
    entity_id: string;
    event_name: string;
    created_at: string;
  }[];
};

export async function fetchDashboardSummary(): Promise<DashboardSummary> {
  return apiJson("/api/dashboard/summary");
}

export async function fetchNetworkConfig(): Promise<NetworkConfig> {
  return apiJson("/api/network");
}

export type AgentApiResponse = {
  agent_id: string;
  name: string;
  role: string;
  specialty: string;
  metadata: unknown;
  total_jobs: number;
  successful_validations: number;
  reputation_score: number;
  last_updated: string;
};

export async function fetchAgent(agentId: string): Promise<AgentApiResponse> {
  return apiJson(`/api/agents/${encodeURIComponent(agentId)}`);
}

export async function fetchOnchainAgent(agentId: string): Promise<OnchainAgentResponse> {
  return apiJson(`/api/agents/${encodeURIComponent(agentId)}/onchain`);
}
