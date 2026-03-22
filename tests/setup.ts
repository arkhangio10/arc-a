process.env.NODE_ENV = process.env.NODE_ENV ?? "test";
process.env.DATABASE_URL =
  process.env.DATABASE_URL ?? "postgresql://arca:arca@localhost:5432/arca?schema=public";
process.env.AI_PROVIDER = process.env.AI_PROVIDER ?? "mock";
process.env.PAYMENT_PROVIDER = process.env.PAYMENT_PROVIDER ?? "mock";
process.env.BLOCKCHAIN_PROVIDER = process.env.BLOCKCHAIN_PROVIDER ?? "mock";
process.env.LOG_LEVEL = "error";
