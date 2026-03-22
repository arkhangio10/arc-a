import { motion } from "framer-motion";
import { AlertTriangle, ArrowRight, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Claim, Encounter } from "@/types/arca";

function RiskGauge({ score }: { score: number }) {
  const color = score < 30 ? "text-success" : score < 60 ? "text-warning" : "text-destructive";
  const bg = score < 30 ? "bg-success" : score < 60 ? "bg-warning" : "bg-destructive";
  return (
    <div className="booking-card p-5 text-center space-y-3">
      <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Denial risk</p>
      <p className={`text-4xl font-extrabold ${color}`}>{score}%</p>
      <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${bg}`} style={{ width: `${score}%` }} />
      </div>
      <p className="text-xs text-muted-foreground">
        {score < 30 ? "Low risk, looking good." : score < 60 ? "Medium risk." : "High risk, review carefully."}
      </p>
    </div>
  );
}

export default function ClaimReviewPage({
  encounter,
  claim,
  onContinue,
}: {
  encounter: Encounter;
  claim: Claim;
  onContinue: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-5xl mx-auto w-full px-4 py-8 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-foreground">Claim draft review</h2>
          <p className="text-sm text-muted-foreground">
            Claim <span className="font-mono font-bold text-foreground">{claim.claim_id}</span> · {encounter.specialty}
            {" · "}
            {encounter.visit_type}
          </p>
        </div>
        <Badge className="bg-accent/10 text-accent border-accent/20 font-bold text-xs">AI generated</Badge>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="booking-card p-5 space-y-3">
          <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Clinical note</h3>
          <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{encounter.clinical_note}</p>
        </div>

        <div className="space-y-4">
          <div className="booking-card p-5 space-y-4">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">AI recommendations</h3>
            <div>
              <p className="text-xs font-bold text-foreground mb-2">CPT codes</p>
              <div className="flex flex-wrap gap-2">
                {claim.cpt_codes.map((c) => (
                  <span key={c.code} className="inline-flex items-center gap-1.5 bg-success/10 text-success text-xs font-mono font-bold px-2.5 py-1 rounded-md">
                    <CheckCircle2 className="w-3 h-3" /> {c.code} - {c.description}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <p className="text-xs font-bold text-foreground mb-2">ICD-10 codes</p>
              <div className="flex flex-wrap gap-2">
                {claim.icd10_codes.map((c) => (
                  <span key={c.code} className="inline-flex items-center gap-1.5 bg-warning/10 text-warning text-xs font-mono font-bold px-2.5 py-1 rounded-md">
                    <AlertTriangle className="w-3 h-3" /> {c.code} - {c.description}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="booking-card p-5 space-y-2">
            <h3 className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Justification</h3>
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">{claim.justification_text}</p>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        <RiskGauge score={claim.denial_risk_score} />
        <div className="booking-card p-5 text-center space-y-2">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Estimated charge</p>
          <p className="text-4xl font-extrabold text-foreground">${claim.estimated_charge.toLocaleString()}</p>
          <p className="text-xs text-muted-foreground">From AI analysis</p>
        </div>
        <div className="booking-card p-5 text-center space-y-2">
          <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Encounter ID</p>
          <p className="text-lg font-mono font-bold text-foreground">{encounter.encounter_id}</p>
          <p className="text-xs text-muted-foreground">Reference number</p>
        </div>
      </div>

      <button className="w-full booking-search-bar !py-4 !text-base !rounded-lg text-center flex items-center justify-center gap-2" onClick={onContinue}>
        Proceed to payment <ArrowRight className="w-4 h-4" />
      </button>
    </motion.div>
  );
}
