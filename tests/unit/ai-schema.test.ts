import { describe, expect, it } from "vitest";
import { analysisOutputSchema } from "../../src/modules/ai/schemas/analysis-output.schema.js";

describe("analysisOutputSchema", () => {
  it("accepts valid mock output", () => {
    const parsed = analysisOutputSchema.safeParse({
      summary: "demo",
      cpt_codes: [
        {
          code: "99214",
          description: "visit",
          confidence: 0.9,
          justification: "demo",
        },
      ],
      icd10_codes: [
        {
          code: "I10",
          description: "htn",
          confidence: 0.9,
          justification: "demo",
        },
      ],
      denial_risk_score: 0.2,
      denial_risk_label: "low",
      estimated_charge_usd: 100,
      requires_payment: true,
    });
    expect(parsed.success).toBe(true);
  });

  it("accepts title-case denial label and string booleans from models", () => {
    const parsed = analysisOutputSchema.safeParse({
      summary: "demo",
      cpt_codes: [
        { code: "99214", description: "visit", confidence: "0.9", justification: "demo" },
      ],
      icd10_codes: [{ code: "I10", description: "htn", confidence: 0.9, justification: "demo" }],
      denial_risk_score: "0.2",
      denial_risk_label: "Medium",
      estimated_charge_usd: "150.5",
      requires_payment: "false",
    });
    expect(parsed.success).toBe(true);
  });
});
