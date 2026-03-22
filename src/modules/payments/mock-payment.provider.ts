import type { Env } from "../../config/env.js";
import type {
  CreatePaymentChallengeInput,
  PaymentChallengeResult,
  PaymentProvider,
  PaymentVerificationResult,
  VerifyPaymentInput,
} from "./payment.provider.js";

export class MockPaymentProvider implements PaymentProvider {
  constructor(private readonly env: Env) {}

  async createPaymentChallenge(input: CreatePaymentChallengeInput): Promise<PaymentChallengeResult> {
    const challenge = {
      scheme: "exact",
      network: this.env.X402_NETWORK,
      asset: this.env.X402_ASSET,
      price_usd: input.amountUsd.toFixed(2),
      pay_to: this.env.X402_RECEIVER_ADDRESS ?? "0x0000000000000000000000000000000000000000",
    };
    return {
      challenge,
      raw: { provider: "mock", claimId: input.claimId },
    };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<PaymentVerificationResult> {
    if (this.env.MOCK_PAYMENT_AUTO_PAID) {
      return {
        status: "paid",
        providerPaymentReference: `mock_${input.claimId}`,
        raw: { autoPaid: true },
      };
    }
    return {
      status: "pending",
      providerPaymentReference: `mock_pending_${input.claimId}`,
      raw: { pending: true },
    };
  }
}
