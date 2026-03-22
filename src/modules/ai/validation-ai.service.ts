import type { AIProvider } from "./ai.provider.js";
import { validationAiOutputSchema } from "./schemas/analysis-output.schema.js";

export class ValidationAIService {
  constructor(private readonly ai: AIProvider) {}

  async commentsForValidation(payload: {
    encounterNote: string;
    claimJson: unknown;
  }): Promise<string> {
    const user = `VALIDATION\nEncounter note:\n${payload.encounterNote}\n\nClaim JSON:\n${JSON.stringify(payload.claimJson)}`;
    const raw = await this.ai.completeJson({
      system:
        "You assist with a demo billing validation. Output strict JSON: { \"comments\": string }. Be concise. Do not override deterministic rules.",
      user,
    });
    let json: unknown;
    try {
      json = JSON.parse(raw);
    } catch {
      return "Demo validation comment unavailable (AI parse).";
    }
    const parsed = validationAiOutputSchema.safeParse(json);
    if (parsed.success) return parsed.data.comments;
    return "Demo validation comment unavailable (AI parse).";
  }
}
