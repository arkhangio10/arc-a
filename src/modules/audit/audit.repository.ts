import type { Prisma, PrismaClient } from "@prisma/client";

export class AuditRepository {
  constructor(private readonly prisma: PrismaClient) {}

  create(data: {
    entityType: string;
    entityId: string;
    eventName: string;
    payloadJson: Prisma.InputJsonValue;
  }) {
    return this.prisma.auditLog.create({ data });
  }

  findByEntity(entityType: string, entityId: string) {
    return this.prisma.auditLog.findMany({
      where: { entityType, entityId },
      orderBy: { createdAt: "asc" },
    });
  }
}
