import { describe, expect, it } from "vitest";
import { loadEnv } from "../../src/config/env.js";
import { MockPaymentProvider } from "../../src/modules/payments/mock-payment.provider.js";

describe("MockPaymentProvider", () => {
  it("returns paid when MOCK_PAYMENT_AUTO_PAID is true", async () => {
    process.env.MOCK_PAYMENT_AUTO_PAID = "true";
    const env = loadEnv();
    const p = new MockPaymentProvider(env);
    const v = await p.verifyPayment({ claimId: "clm_x", amountUsd: 0.1 });
    expect(v.status).toBe("paid");
  });
});
