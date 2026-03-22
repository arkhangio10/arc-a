export interface Encounter {
  encounter_id: string;
  clinical_note: string;
  specialty: string;
  visit_type: string;
}

export interface Claim {
  claim_id: string;
  encounter_id: string;
  cpt_codes: { code: string; description: string }[];
  icd10_codes: { code: string; description: string }[];
  justification_text: string;
  /** 0-100 for UI risk gauge (derived from API 0-1). */
  denial_risk_score: number;
  estimated_charge: number;
  denial_risk_label?: string;
  requires_payment?: boolean;
}

export interface Payment {
  payment_status: "pending" | "processing" | "completed" | "failed";
  tx_hash: string;
  amount: number;
  network: string;
  asset: string;
}

export interface Validation {
  validation_status: "pending" | "validated" | "failed";
  validation_score: number;
  tx_hash: string;
}

export interface Agent {
  agent_id: string;
  name: string;
  reputation_score: number;
  total_jobs: number;
  success_rate: number;
  total_volume: number;
  recent_claims: {
    claim_id: string;
    encounter_id: string;
    validation_status: string;
    date: string;
    charge: number;
  }[];
}

export type AppStep = "landing" | "intake" | "review" | "payment" | "validation" | "dashboard";

export type IntakeFormValues = {
  clinical_note: string;
  specialty: string;
  visit_type: string;
};

export type FinalizeUiPayload = {
  txHash: string;
  txExplorerUrl?: string | null;
  chainName?: string;
  /** 0-100 for display */
  validationScore: number;
  validationComments: string;
  onchainWarning?: string | null;
};
