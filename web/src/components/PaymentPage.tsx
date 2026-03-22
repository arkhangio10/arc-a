import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { CreditCard, ExternalLink, Lock } from "lucide-react";
import type { Claim, FinalizeUiPayload } from "@/types/arca";
import { finalizeClaimApi, type FinalizeFinalized, type FinalizePaymentRequired } from "@/lib/arca-api";
import { toast } from "sonner";

function isPaymentRequired(
  r: FinalizePaymentRequired | FinalizeFinalized,
): r is FinalizePaymentRequired {
  return (r as FinalizePaymentRequired).status === "payment_required";
}

function mapFinalizeToPayload(fin: FinalizeFinalized): FinalizeUiPayload {
  const v = fin.validation;
  const raw = v ? Number(v.validation_score) : 0;
  const scorePct = raw <= 1 ? Math.round(raw * 100) : Math.round(raw);
  return {
    txHash: fin.tx_hash ?? "0x0",
    txExplorerUrl: fin.tx_explorer_url,
    chainName: fin.chain_name,
    validationScore: Math.min(100, Math.max(0, scorePct)),
    validationComments: v?.comments ?? "",
    onchainWarning: fin.onchain_warning?.message ?? null,
  };
}

export default function PaymentPage({
  claim,
  onComplete,
}: {
  claim: Claim;
  onComplete: (payload: FinalizeUiPayload) => void;
}) {
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [challenge, setChallenge] = useState<FinalizePaymentRequired | null>(null);

  const finalizeOnce = useCallback(async (): Promise<boolean> => {
    setBusy(true);
    try {
      const result = await finalizeClaimApi(claim.claim_id);
      if (isPaymentRequired(result)) {
        setChallenge(result);
        toast.message(result.message || "Payment challenge issued.");
        return false;
      }
      const fin = result as FinalizeFinalized;
      onCompleteRef.current(mapFinalizeToPayload(fin));
      return true;
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Finalize failed");
      return false;
    } finally {
      setBusy(false);
    }
  }, [claim.claim_id]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      await finalizeOnce();
      if (!cancelled) setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [claim.claim_id, finalizeOnce]);

  const handlePaymentProof = async () => {
    await finalizeOnce();
  };

  const feeUsd = challenge ? Number.parseFloat(challenge.payment_request.price_usd) : 0;

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-6 py-20">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
          className="w-14 h-14 rounded-full border-4 border-muted border-t-cta"
        />
        <p className="text-sm text-muted-foreground">Preparing payment challenge and on-chain attestation...</p>
      </div>
    );
  }

  if (challenge) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg mx-auto w-full px-4 py-8 space-y-6">
        <div>
          <h2 className="text-xl font-extrabold text-foreground">Payment challenge</h2>
          <p className="text-sm text-muted-foreground mt-0.5">
            Complete the Avalanche payment step to unlock final claim packaging and attestation.
          </p>
        </div>

        <div className="booking-card p-6 space-y-5">
          <div className="space-y-3">
            <div className="flex justify-between items-center py-2">
              <span className="text-sm text-muted-foreground">Claim ID</span>
              <span className="font-mono text-sm font-bold text-foreground">{claim.claim_id}</span>
            </div>
            <div className="flex justify-between items-center py-2">
              <span className="text-sm text-muted-foreground">Amount</span>
              <span className="text-xl font-extrabold text-foreground">${feeUsd.toFixed(2)}</span>
            </div>
          </div>

          <div className="bg-background rounded-lg p-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground">Chain</span>
              <span>{challenge.chain_name}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground">x402 network</span>
              <span className="font-mono text-xs">{challenge.payment_request.network}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-muted-foreground">Asset</span>
              <span>{challenge.payment_request.asset}</span>
            </div>
            <div className="flex flex-col gap-1">
              <span className="text-xs font-bold text-muted-foreground">Pay to</span>
              <span className="font-mono text-xs break-all">{challenge.payment_request.pay_to}</span>
            </div>
          </div>

          <button
            className="w-full booking-search-bar !py-4 !text-base !rounded-lg text-center flex items-center justify-center gap-2 disabled:opacity-50"
            disabled={busy}
            onClick={handlePaymentProof}
          >
            <CreditCard className="w-5 h-5" />
            I completed payment, verify and finalize
          </button>

          <p className="text-xs text-center text-muted-foreground flex items-center justify-center gap-1.5">
            <Lock className="w-3 h-3" />
            For live demos, connect `X402_VERIFY_URL` to your facilitator bridge. `MOCK_PAYMENT_AUTO_PAID=true`
            remains available as a fallback.
          </p>
        </div>
      </motion.div>
    );
  }

  if (busy) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-6 py-20">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
          className="w-14 h-14 rounded-full border-4 border-muted border-t-cta"
        />
        <div className="text-center space-y-1">
          <p className="text-lg font-bold text-foreground">Finalizing claim</p>
          <p className="text-sm text-muted-foreground">Recording payment, packaging claim, and writing to Avalanche</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-lg mx-auto w-full px-4 py-8 space-y-6">
      <div>
        <h2 className="text-xl font-extrabold text-foreground">Retry finalize</h2>
        <p className="text-sm text-muted-foreground mt-0.5">If the payment has already settled, retry verification.</p>
      </div>
      <button className="w-full booking-search-bar !py-4 !rounded-lg flex items-center justify-center gap-2" onClick={() => void finalizeOnce()}>
        Retry finalize
        <ExternalLink className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
