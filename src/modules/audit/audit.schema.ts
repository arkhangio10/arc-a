import { z } from "zod";

export const auditEntityTypeSchema = z.enum(["claim", "encounter", "payment", "agent", "validation"]);

export type AuditEntityType = z.infer<typeof auditEntityTypeSchema>;
