import type { AIProvider } from "./ai.provider.js";
import { analysisOutputSchema, type AnalysisOutput } from "./schemas/analysis-output.schema.js";

const SYSTEM = `You are a demo coding assistant for a hackathon. Output a single raw JSON object only — no markdown, no code fences, no text before or after the JSON.
Use cautious language. Never claim medical certainty. Prefix suggestions as mock/demo estimates.
Fields: summary, cpt_codes[], icd10_codes[] (each with code, description, confidence 0-1, justification),
denial_risk_score (0-1), denial_risk_label (low|medium|high), estimated_charge_usd (number, demo estimate),
requires_payment (boolean).`;

/** GPT often wraps JSON in \`\`\`json fences despite instructions. */
function stripMarkdownJsonFence(raw: string): string {
  const t = raw.trim();
  const m = /^\s*```(?:json)?\s*\r?\n?([\s\S]*?)\r?\n?```\s*$/i.exec(t);
  if (m) return m[1].trim();
  return t;
}

export class AnalysisService {
  constructor(private readonly ai: AIProvider) {}

  async analyzeEncounterNote(note: string, specialty: string, visitType: string): Promise<AnalysisOutput> {
    const user = `Specialty: ${specialty}. Visit type: ${visitType}. Encounter note (synthetic demo): ${note}`;
    const raw = await this.ai.completeJson({ system: SYSTEM, user });
    const parsed = this.tryValidateAnalysis(raw);
    if (parsed.success) return parsed.data;

    const repair = await this.ai.completeJson({
      system: `${SYSTEM}\nYour previous JSON failed validation. Fix JSON to match the schema exactly.`,
      user: `Invalid prior output:\n${raw}\n\nOriginal request:\n${user}`,
    });
    const second = this.tryValidateAnalysis(repair);
    if (second.success) return second.data;

    console.warn("AI output failed schema validation after retry; using deterministic demo fallback.");
    return this.buildFallbackAnalysis(note, specialty, visitType);
  }

  private tryValidateAnalysis(raw: string) {
    const parsedJson = this.tryParseAnalysisJson(raw);
    if (parsedJson === null) {
      return analysisOutputSchema.safeParse({ __invalid_json__: true });
    }
    return analysisOutputSchema.safeParse(this.normalizeAnalysisJson(parsedJson));
  }

  private tryParseAnalysisJson(raw: string): unknown | null {
    const stripped = stripMarkdownJsonFence(raw);
    try {
      return JSON.parse(stripped);
    } catch {
      return null;
    }
  }

  private normalizeAnalysisJson(raw: unknown): unknown {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return raw;

    const obj = raw as Record<string, unknown>;
    const cpt = this.normalizeCodes(
      obj.cpt_codes ?? obj.cptCodes ?? obj.cpts ?? obj.procedures ?? obj.procedure_codes,
    );
    const icd10 = this.normalizeCodes(
      obj.icd10_codes ?? obj.icd10Codes ?? obj.icd10 ?? obj.diagnoses ?? obj.diagnosis_codes,
    );

    return {
      summary: this.pickString(obj.summary, obj.encounter_summary, obj.note_summary),
      cpt_codes: cpt,
      icd10_codes: icd10,
      denial_risk_score: this.pickValue(obj.denial_risk_score, obj.denialRiskScore, obj.risk_score),
      denial_risk_label: this.pickValue(obj.denial_risk_label, obj.denialRiskLabel, obj.risk_label),
      estimated_charge_usd: this.pickValue(
        obj.estimated_charge_usd,
        obj.estimatedChargeUsd,
        obj.estimated_charge,
      ),
      requires_payment: this.pickValue(obj.requires_payment, obj.requiresPayment, obj.payment_required),
    };
  }

  private normalizeCodes(value: unknown): unknown[] {
    if (!Array.isArray(value)) return [];
    return value.map((item) => {
      if (!item || typeof item !== "object" || Array.isArray(item)) return item;
      const code = item as Record<string, unknown>;
      return {
        code: this.pickString(code.code, code.cpt, code.icd10, code.id),
        description: this.pickString(code.description, code.label, code.title),
        confidence: this.pickValue(code.confidence, code.score, code.probability),
        justification: this.pickString(code.justification, code.reason, code.rationale),
      };
    });
  }

  private pickString(...values: unknown[]): unknown {
    const found = values.find((value) => typeof value === "string" && value.trim().length > 0);
    return typeof found === "string" ? found.trim() : values[0];
  }

  private pickValue(...values: unknown[]): unknown {
    return values.find((value) => value !== undefined) ?? values[0];
  }

  private buildFallbackAnalysis(note: string, specialty: string, visitType: string): AnalysisOutput {
    const normalizedVisit = visitType.trim().toLowerCase();
    const normalizedNote = note.toLowerCase();

    const cptCode =
      normalizedVisit.includes("annual")
        ? {
            code: "99395",
            description: "Preventive medicine evaluation and management (demo estimate)",
          }
        : normalizedVisit.includes("initial") || normalizedVisit.includes("new")
          ? {
              code: "99204",
              description: "Office or other outpatient visit for a new patient (demo estimate)",
            }
          : {
              code: "99214",
              description: "Office or other outpatient follow-up visit (demo estimate)",
            };

    const icd10Code = normalizedVisit.includes("annual")
      ? {
          code: "Z00.00",
          description: "General adult medical examination without abnormal findings (demo)",
        }
      : normalizedNote.includes("hypertension") || normalizedNote.includes("high blood pressure")
        ? {
            code: "I10",
            description: "Essential hypertension (demo)",
          }
        : normalizedNote.includes("chest pain")
          ? {
              code: "R07.9",
              description: "Chest pain, unspecified (demo)",
            }
          : normalizedNote.includes("diabetes")
            ? {
                code: "E11.9",
                description: "Type 2 diabetes mellitus without complications (demo)",
              }
            : normalizedNote.includes("rash")
              ? {
                  code: "R21",
                  description: "Rash and other nonspecific skin eruption (demo)",
                }
              : normalizedNote.includes("headache")
                ? {
                    code: "R51.9",
                    description: "Headache, unspecified (demo)",
                  }
                : {
                    code: "R69",
                    description: "Illness, unspecified (demo)",
                  };

    const denialRiskScore = normalizedNote.trim().length < 40 ? 0.42 : 0.18;

    return {
      summary: `Demo fallback summary for ${specialty} ${visitType} encounter based on the provided synthetic note.`,
      cpt_codes: [
        {
          ...cptCode,
          confidence: 0.72,
          justification: "Deterministic demo fallback used because AI output could not be validated.",
        },
      ],
      icd10_codes: [
        {
          ...icd10Code,
          confidence: 0.7,
          justification: "Deterministic demo fallback inferred from encounter note keywords.",
        },
      ],
      denial_risk_score: denialRiskScore,
      denial_risk_label: denialRiskScore >= 0.4 ? "medium" : "low",
      estimated_charge_usd: normalizedVisit.includes("annual") ? 180 : normalizedVisit.includes("initial") ? 220 : 120,
      requires_payment: true,
    };
  }
}
