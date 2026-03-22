import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildContainer } from "../../src/di/container.js";
import { buildApp } from "../../src/server/app.js";

describe("ARC-A HTTP API", () => {
  let app: Awaited<ReturnType<typeof buildApp>>;
  let c: ReturnType<typeof buildContainer>;

  beforeAll(async () => {
    c = buildContainer();
    app = await buildApp(c);
    await c.prisma.$connect();
  });

  afterAll(async () => {
    await app.close();
    await c.prisma.$disconnect();
  });

  it("GET /health", async () => {
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
  });

  it("GET /ready", async () => {
    const res = await app.inject({ method: "GET", url: "/ready" });
    expect([200, 503]).toContain(res.statusCode);
  });

  it("GET /api/dashboard/summary", async () => {
    const res = await app.inject({ method: "GET", url: "/api/dashboard/summary" });
    expect(res.statusCode).toBe(200);
    const body = res.json() as { total_encounters: number };
    expect(typeof body.total_encounters).toBe("number");
  });
});
