import { useCallback, useState } from "react";
import { toast } from "sonner";
import ProgressBar from "@/components/ProgressBar";
import LandingPage from "@/components/LandingPage";
import IntakePage from "@/components/IntakePage";
import ClaimReviewPage from "@/components/ClaimReviewPage";
import PaymentPage from "@/components/PaymentPage";
import ValidationPage from "@/components/ValidationPage";
import DashboardPage from "@/components/DashboardPage";
import type { AppStep, Claim, Encounter, FinalizeUiPayload, IntakeFormValues } from "@/types/arca";
import {
  analyzeEncounterApi,
  createEncounterApi,
  mapAnalyzeToClaim,
  mapSpecialtyToApi,
  mapVisitTypeToApi,
} from "@/lib/arca-api";

export default function Index() {
  const [step, setStep] = useState<AppStep>("landing");
  const [encounter, setEncounter] = useState<Encounter | null>(null);
  const [claim, setClaim] = useState<Claim | null>(null);
  const [finalizePayload, setFinalizePayload] = useState<FinalizeUiPayload | null>(null);

  const handlePaymentComplete = useCallback((payload: FinalizeUiPayload) => {
    setFinalizePayload(payload);
    setStep("validation");
  }, []);

  const handleIntakeAnalyze = async (values: IntakeFormValues) => {
    try {
      const patientHash = `0x${Date.now().toString(16)}`;
      const created = await createEncounterApi({
        patient_hash: patientHash,
        visit_type: mapVisitTypeToApi(values.visit_type),
        specialty: mapSpecialtyToApi(values.specialty),
        encounter_note: values.clinical_note,
      });

      const enc: Encounter = {
        encounter_id: created.encounter_id,
        clinical_note: values.clinical_note,
        specialty: values.specialty,
        visit_type: values.visit_type,
      };
      setEncounter(enc);

      const analyzed = await analyzeEncounterApi(created.encounter_id);
      setClaim(mapAnalyzeToClaim(analyzed, enc));
      setStep("review");
      toast.success("Encounter analyzed, claim draft ready.");
    } catch (e) {
      console.error(e);
      toast.error(e instanceof Error ? e.message : "Failed to create encounter or analyze");
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {step !== "landing" && (
        <header className="booking-header sticky top-0 z-50">
          <div className="max-w-6xl mx-auto flex items-center justify-between px-4 py-3">
            <span
              className="text-lg font-extrabold text-primary-foreground tracking-tight cursor-pointer"
              onClick={() => setStep("landing")}
            >
              ARC-A
            </span>
            <span className="text-xs text-primary-foreground/50 font-mono hidden sm:block">
              Autonomous Revenue Cycle Agent
            </span>
          </div>
          <div className="bg-primary/90">
            <ProgressBar current={step} />
          </div>
        </header>
      )}

      <main className="flex-1 flex flex-col">
        {step === "landing" && <LandingPage onStart={() => setStep("intake")} />}
        {step === "intake" && <IntakePage onAnalyze={handleIntakeAnalyze} />}
        {step === "review" && encounter && claim && (
          <ClaimReviewPage encounter={encounter} claim={claim} onContinue={() => setStep("payment")} />
        )}
        {step === "payment" && claim && <PaymentPage claim={claim} onComplete={handlePaymentComplete} />}
        {step === "validation" && finalizePayload && (
          <ValidationPage
            txHash={finalizePayload.txHash}
            txExplorerUrl={finalizePayload.txExplorerUrl}
            chainName={finalizePayload.chainName}
            validationScore={finalizePayload.validationScore}
            validationComments={finalizePayload.validationComments}
            onchainWarning={finalizePayload.onchainWarning}
            onContinue={() => setStep("dashboard")}
          />
        )}
        {step === "dashboard" && <DashboardPage />}
      </main>
    </div>
  );
}
