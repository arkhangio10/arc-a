import { describe, expect, it } from "vitest";
import { createEncounterBodySchema } from "../../src/modules/encounters/encounter.schema.js";

describe("createEncounterBodySchema", () => {
  it("requires core fields", () => {
    const parsed = createEncounterBodySchema.safeParse({
      provider_id: "p",
      facility_id: "f",
      patient_hash: "h",
      visit_type: "outpatient",
      specialty: "cardiology",
      encounter_note: "note",
    });
    expect(parsed.success).toBe(true);
  });
});
