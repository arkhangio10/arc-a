import type { AIProvider, CompleteJsonParams } from "./ai.provider.js";

export class MockAIProvider implements AIProvider {
  async completeJson(params: CompleteJsonParams): Promise<string> {
    // Deterministic demo JSON — not medically authoritative.
    if (params.user.includes("VALIDATION")) {
      return JSON.stringify({
        comments:
          "Demo validation summary: suggested codes appear consistent with the synthetic encounter note for review.",
      });
    }
    return JSON.stringify({
      summary: "Synthetic encounter summary for demo review only.",
      cpt_codes: [
        {
          code: "99214",
          description: "Office visit, established patient (demo estimate)",
          confidence: 0.91,
          justification:
            "Mock recommendation for review — moderate complexity suggested based on synthetic note.",
        },
      ],
      icd10_codes: [
        {
          code: "I10",
          description: "Essential hypertension (demo)",
          confidence: 0.95,
          justification: "Mock recommendation for review — diagnosis mentioned in synthetic note.",
        },
      ],
      denial_risk_score: 0.18,
      denial_risk_label: "low",
      estimated_charge_usd: 120,
      requires_payment: true,
    });
  }
}
