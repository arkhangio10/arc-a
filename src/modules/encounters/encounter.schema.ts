import { z } from "zod";

export const createEncounterBodySchema = z.object({
  provider_id: z.string().min(1),
  facility_id: z.string().min(1),
  patient_hash: z.string().min(1),
  visit_type: z.string().min(1),
  specialty: z.string().min(1),
  encounter_note: z.string().min(1),
  attachments: z.array(z.unknown()).default([]),
});

export type CreateEncounterBody = z.infer<typeof createEncounterBodySchema>;
