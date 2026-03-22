import { motion } from "framer-motion";
import { ArrowRight, CheckCircle, ExternalLink, Shield } from "lucide-react";

export default function ValidationPage({
  txHash,
  txExplorerUrl,
  chainName,
  validationScore,
  validationComments,
  onchainWarning,
  onContinue,
}: {
  txHash: string;
  txExplorerUrl?: string | null;
  chainName?: string;
  validationScore: number;
  validationComments: string;
  onchainWarning?: string | null;
  onContinue: () => void;
}) {
  const displayHash = txHash && txHash.length > 2 ? txHash : "-";

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.97 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-lg mx-auto w-full px-4 py-8 space-y-6"
    >
      <div className="booking-card p-8 text-center space-y-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 200, damping: 15, delay: 0.2 }}
        >
          <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mx-auto">
            <CheckCircle className="w-10 h-10 text-success" />
          </div>
        </motion.div>

        <div className="space-y-2">
          <h2 className="text-2xl font-extrabold text-foreground">Claim validated</h2>
          <span className="inline-flex items-center gap-1.5 bg-success/10 text-success text-sm font-bold px-3 py-1 rounded-full">
            <Shield className="w-3.5 h-3.5" /> Recorded via ARC-A on {chainName ?? "Avalanche"}
          </span>
        </div>

        <div className="space-y-3 text-left">
          <div className="bg-background rounded-lg p-4">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Validation score</p>
            <p className="text-3xl font-extrabold text-foreground">
              {validationScore}
              <span className="text-lg text-muted-foreground font-bold">/100</span>
            </p>
          </div>

          {validationComments ? (
            <div className="bg-background rounded-lg p-4">
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Comments</p>
              <p className="text-sm text-foreground whitespace-pre-wrap">{validationComments}</p>
            </div>
          ) : null}

          {onchainWarning ? (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 text-sm text-amber-900">
              <p className="font-bold mb-1">On-chain notice</p>
              <p>{onchainWarning}</p>
            </div>
          ) : null}

          <div className="bg-background rounded-lg p-4">
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider mb-1">Transaction hash</p>
            {txExplorerUrl ? (
              <a
                href={txExplorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-sm font-mono text-accent hover:underline break-all flex items-center gap-1"
              >
                {displayHash.slice(0, 22)}...{displayHash.slice(-8)}
                <ExternalLink className="w-3 h-3 flex-shrink-0" />
              </a>
            ) : (
              <p className="text-sm font-mono break-all">{displayHash}</p>
            )}
          </div>
        </div>
      </div>

      <button
        className="w-full booking-search-bar !py-4 !text-base !rounded-lg text-center flex items-center justify-center gap-2"
        onClick={onContinue}
      >
        View dashboard <ArrowRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
