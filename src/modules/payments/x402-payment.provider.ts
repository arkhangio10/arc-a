import type { Env } from "../../config/env.js";
import type {
  CreatePaymentChallengeInput,
  PaymentChallengeResult,
  PaymentProvider,
  PaymentVerificationResult,
  VerifyPaymentInput,
} from "./payment.provider.js";

/**
 * x402-shaped provider: builds HTTP-402-style challenge payloads.
 * The verification hook can point to a lightweight adapter in front of a
 * facilitator such as x402-rs for Avalanche Fuji settlement checks.
 */
export class X402PaymentProvider implements PaymentProvider {
  constructor(private readonly env: Env) {}

  async createPaymentChallenge(input: CreatePaymentChallengeInput): Promise<PaymentChallengeResult> {
    const challenge = {
      scheme: "exact",
      network: this.env.X402_NETWORK,
      asset: this.env.X402_ASSET,
      price_usd: input.amountUsd.toFixed(2),
      pay_to: this.env.X402_RECEIVER_ADDRESS ?? "0x0000000000000000000000000000000000000000",
    };
    const raw = {
      facilitator_url: this.env.X402_FACILITATOR_URL ?? null,
      verify_url: this.env.X402_VERIFY_URL ?? null,
      note:
        "Adapter-ready x402 challenge. Point X402_VERIFY_URL at your facilitator bridge or settlement verifier.",
      claim_id: input.claimId,
    };
    return { challenge, raw };
  }

  async verifyPayment(input: VerifyPaymentInput): Promise<PaymentVerificationResult> {
    if (this.env.X402_VERIFY_URL) {
      try {
        const res = await fetch(this.env.X402_VERIFY_URL, {
          method: "POST",
          headers: {
            "content-type": "application/json",
            ...(this.env.X402_VERIFY_BEARER_TOKEN
              ? { authorization: `Bearer ${this.env.X402_VERIFY_BEARER_TOKEN}` }
              : {}),
          },
          body: JSON.stringify({
            claimId: input.claimId,
            amountUsd: input.amountUsd,
            network: this.env.X402_NETWORK,
            asset: this.env.X402_ASSET,
            receiver: this.env.X402_RECEIVER_ADDRESS ?? null,
          }),
        });

        if (res.ok) {
          const body = (await res.json()) as PaymentVerificationResult;
          if (body.status === "paid" || body.status === "pending" || body.status === "failed") {
            return body;
          }
        }
      } catch {
        // Fall back to deterministic hackathon mode when the adapter is unreachable.
      }
    }

    if (this.env.MOCK_PAYMENT_AUTO_PAID) {
      return {
        status: "paid",
        providerPaymentReference: `x402_${input.claimId}`,
        raw: {
          stub: true,
          paid: true,
          mode: "auto_paid",
        },
      };
    }

    return {
      status: "pending",
      providerPaymentReference: `x402_pending_${input.claimId}`,
      raw: {
        stub: true,
        facilitator_url: this.env.X402_FACILITATOR_URL ?? null,
        verify_url: this.env.X402_VERIFY_URL ?? null,
      },
    };
  }
}
