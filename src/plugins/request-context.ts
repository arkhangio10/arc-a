import type { FastifyInstance } from "fastify";
import { randomUUID } from "node:crypto";

export async function registerRequestContext(app: FastifyInstance) {
  app.addHook("onRequest", async (req, reply) => {
    const headerId = req.headers["x-request-id"];
    const id = typeof headerId === "string" && headerId.length > 0 ? headerId : randomUUID();
    reply.header("x-request-id", id);
    (req as { startTime?: number }).startTime = Date.now();
  });

  app.addHook("onResponse", async (req, res) => {
    const start = (req as { startTime?: number }).startTime;
    const ms = start ? Date.now() - start : 0;
    req.log.info({ requestId: req.id, statusCode: res.statusCode, ms }, "request_completed");
  });
}
