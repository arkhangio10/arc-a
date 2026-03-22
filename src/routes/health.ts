import type { FastifyInstance } from "fastify";
import type { PrismaClient } from "@prisma/client";

export function registerHealthRoutes(app: FastifyInstance, prisma: PrismaClient) {
  app.get("/health", async () => ({ status: "ok" }));

  app.get("/ready", async (req, reply) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return { status: "ready" };
    } catch (e) {
      req.log.error(e);
      return reply.status(503).send({ status: "not_ready" });
    }
  });
}
