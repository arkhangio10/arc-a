import type { Prisma } from "@prisma/client";
import { AuditRepository } from "./audit.repository.js";

export class AuditService {
  constructor(private readonly repo: AuditRepository) {}

  async append(
    entityType: string,
    entityId: string,
    eventName: string,
    payloadJson: Prisma.InputJsonValue,
  ) {
    return this.repo.create({
      entityType,
      entityId,
      eventName,
      payloadJson,
    });
  }

  listForEntity(entityType: string, entityId: string) {
    return this.repo.findByEntity(entityType, entityId);
  }
}
