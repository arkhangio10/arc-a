import Fastify from "fastify";
import sensible from "@fastify/sensible";
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientRustPanicError,
  PrismaClientUnknownRequestError,
  PrismaClientValidationError,
} from "@prisma/client/runtime/library";
import type { AppContainer } from "../di/container.js";
import { AppError, isAppError } from "../lib/errors.js";
import { registerCors } from "../plugins/cors.js";
import { registerRequestContext } from "../plugins/request-context.js";
import { registerSwagger } from "../plugins/swagger.js";
import { registerHealthRoutes } from "../routes/health.js";
import { registerApiRoutes } from "../routes/api.js";

export async function buildApp(c: AppContainer) {
  const app = Fastify({
    logger:
      c.env.NODE_ENV === "development"
        ? {
            level: c.env.LOG_LEVEL,
            transport: {
              target: "pino-pretty",
              options: { colorize: true, translateTime: "SYS:standard" },
            },
          }
        : { level: c.env.LOG_LEVEL },
    bodyLimit: 256 * 1024,
  });

  await app.register(sensible);
  await registerCors(app, c.env);
  await registerRequestContext(app);
  await registerSwagger(app);

  registerHealthRoutes(app, c.prisma);
  registerApiRoutes(app, c);

  app.setErrorHandler((err, req, reply) => {
    if (isAppError(err)) {
      return reply.status(err.statusCode).send(err.toJSON());
    }
    if (err instanceof PrismaClientKnownRequestError) {
      req.log.error(err);
      const msg = prismaKnownRequestMessage(err);
      return reply.status(503).send(
        new AppError("DATABASE_ERROR", msg, 503, { prisma_code: err.code }).toJSON(),
      );
    }
    if (err instanceof PrismaClientValidationError) {
      req.log.error(err);
      return reply.status(400).send(
        new AppError("DATABASE_ERROR", err.message, 400).toJSON(),
      );
    }
    if (err instanceof PrismaClientInitializationError) {
      req.log.error(err);
      return reply.status(503).send(
        new AppError("DATABASE_ERROR", `Database unavailable: ${err.message}`, 503).toJSON(),
      );
    }
    if (err instanceof PrismaClientUnknownRequestError) {
      req.log.error(err);
      return reply.status(503).send(
        new AppError("DATABASE_ERROR", err.message, 503, { prisma: "unknown_request" }).toJSON(),
      );
    }
    if (err instanceof PrismaClientRustPanicError) {
      req.log.error(err);
      return reply.status(503).send(
        new AppError("DATABASE_ERROR", err.message, 503).toJSON(),
      );
    }
    req.log.error(err);
    const dev = c.env.NODE_ENV === "development";
    const message =
      dev && err instanceof Error && err.message
        ? `${err.name}: ${err.message}`
        : "Internal server error";
    return reply.status(500).send({
      error: {
        code: "INTERNAL_ERROR",
        message,
        ...(dev && err instanceof Error ? { details: { name: err.name } } : {}),
      },
    });
  });

  return app;
}

function prismaKnownRequestMessage(err: PrismaClientKnownRequestError): string {
  switch (err.code) {
    case "P2003":
      return "Foreign key constraint failed. Run `pnpm exec prisma migrate deploy` and `pnpm prisma:seed` against this DATABASE_URL.";
    case "P2025":
      return "Record not found for this operation.";
    default:
      return err.message;
  }
}
