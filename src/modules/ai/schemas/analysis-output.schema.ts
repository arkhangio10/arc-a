import { z } from "zod";

export const codeSuggestionSchema = z.object({
  code: z.string(),
  description: z.string(),
  confidence: z.coerce.number().finite().min(0).max(1),
  justification: z.string(),
});

export const analysisOutputSchema = z.object({
  summary: z.string(),
  cpt_codes: z.array(codeSuggestionSchema).min(1),
  icd10_codes: z.array(codeSuggestionSchema).min(1),
  denial_risk_score: z.coerce.number().finite().min(0).max(1),
  /** OpenAI often returns title case; normalize before enum check. */
  denial_risk_label: z.preprocess(
    (v) => (typeof v === "string" ? v.trim().toLowerCase() : v),
    z.enum(["low", "medium", "high"]),
  ),
  estimated_charge_usd: z.coerce.number().finite().nonnegative(),
  requires_payment: z.preprocess((v) => {
    if (typeof v === "boolean") return v;
    if (v === "true" || v === 1) return true;
    if (v === "false" || v === 0) return false;
    return v;
  }, z.boolean()),
});

export type AnalysisOutput = z.infer<typeof analysisOutputSchema>;

export const validationAiOutputSchema = z.object({
  comments: z.string(),
});

export type ValidationAiOutput = z.infer<typeof validationAiOutputSchema>;
