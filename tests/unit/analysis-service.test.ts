import { describe, expect, it } from "vitest";
import { AnalysisService } from "../../src/modules/ai/analysis.service.js";
import type { AIProvider, CompleteJsonParams } from "../../src/modules/ai/ai.provider.js";

class SequenceProvider implements AIProvider {
  private index = 0;

  constructor(private readonly responses: string[]) {}

  async completeJson(_params: CompleteJsonParams): Promise<string> {
    const response = this.responses[Math.min(this.index, this.responses.length - 1)];
    this.index += 1;
    return response;
  }
}

describe("AnalysisService", () => {
  it("accepts common camelCase field variants from model output", async () => {
    const service = new AnalysisService(
      new SequenceProvider([
        JSON.stringify({
          summary: "demo",
          cptCodes: [{ code: "99214", description: "visit", score: "0.9", reason: "demo" }],
          icd10Codes: [{ code: "I10", description: "htn", probability: 0.8, rationale: "demo" }],
          denialRiskScore: "0.2",
          denialRiskLabel: "Medium",
          estimatedChargeUsd: "150.5",
          requiresPayment: "false",
        }),
      ]),
    );

    const result = await service.analyzeEncounterNote("Synthetic note", "cardiology", "follow_up");

    expect(result.denial_risk_label).toBe("medium");
    expect(result.cpt_codes[0]?.justification).toBe("demo");
    expect(result.requires_payment).toBe(false);
  });

  it("falls back to deterministic demo output after two invalid AI responses", async () => {
    const service = new AnalysisService(new SequenceProvider(['{"summary":"missing required fields"}', "not json"]));

    const result = await service.analyzeEncounterNote(
      "Patient presents with chest pain and history of hypertension.",
      "cardiology",
      "Initial Consultation",
    );

    expect(result.summary).toContain("Demo fallback summary");
    expect(result.cpt_codes).toHaveLength(1);
    expect(result.icd10_codes).toHaveLength(1);
    expect(["R07.9", "I10"]).toContain(result.icd10_codes[0]?.code);
  });
});
