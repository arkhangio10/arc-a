export type PaymentChallenge = {
  scheme: string;
  network: string;
  asset: string;
  price_usd: string;
  pay_to: string;
};

export type CreatePaymentChallengeInput = {
  claimId: string;
  amountUsd: number;
};

export type VerifyPaymentInput = {
  claimId: string;
  amountUsd: number;
};

export type PaymentChallengeResult = {
  challenge: PaymentChallenge;
  raw?: unknown;
};

export type PaymentVerificationResult = {
  status: "paid" | "pending" | "failed";
  providerPaymentReference?: string;
  raw?: unknown;
};

export type SettlementResult = {
  settled: boolean;
  raw?: unknown;
};

export interface PaymentProvider {
  createPaymentChallenge(input: CreatePaymentChallengeInput): Promise<PaymentChallengeResult>;
  verifyPayment(input: VerifyPaymentInput): Promise<PaymentVerificationResult>;
  settlePayment?(input: { claimId: string }): Promise<SettlementResult>;
}
