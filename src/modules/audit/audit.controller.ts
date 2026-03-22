import type { FastifyReply, FastifyRequest } from "fastify";
import { auditEntityTypeSchema } from "./audit.schema.js";
import type { AuditService } from "./audit.service.js";

export async function getAuditByEntity(
  req: FastifyRequest<{ Params: { entityType: string; entityId: string } }>,
  reply: FastifyReply,
  auditService: AuditService,
) {
  const params = auditEntityTypeSchema.safeParse(req.params.entityType);
  if (!params.success) {
    return reply.status(400).send({
      error: { code: "VALIDATION_ERROR", message: "Invalid entity type" },
    });
  }
  const rows = await auditService.listForEntity(params.data, req.params.entityId);
  return reply.send({
    entity_type: params.data,
    entity_id: req.params.entityId,
    events: rows.map((r) => ({
      audit_log_id: r.auditLogId,
      event_name: r.eventName,
      payload: r.payloadJson,
      created_at: r.createdAt.toISOString(),
    })),
  });
}
