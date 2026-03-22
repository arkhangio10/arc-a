import type { FastifyInstance } from "fastify";
import type { AuditService } from "./audit.service.js";
import { getAuditByEntity } from "./audit.controller.js";

export function registerAuditRoutes(app: FastifyInstance, auditService: AuditService) {
  app.get("/api/audit/:entityType/:entityId", async (req, reply) => {
    return getAuditByEntity(req as never, reply, auditService);
  });
}
