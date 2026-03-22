import { useState } from "react";
import { motion } from "framer-motion";
import { Upload, FileText, Stethoscope, CalendarCheck } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { IntakeFormValues } from "@/types/arca";

const specialties = ["Cardiology", "General Practice", "Orthopedics", "Neurology", "Dermatology"];
const visitTypes = ["Initial Consultation", "Follow-up", "Annual Physical", "Urgent Care"];

export default function IntakePage({
  onAnalyze,
}: {
  onAnalyze: (values: IntakeFormValues) => Promise<void>;
}) {
  const [note, setNote] = useState("");
  const [specialty, setSpecialty] = useState("");
  const [visitType, setVisitType] = useState("");
  const [loading, setLoading] = useState(false);

  const handleGenerate = async () => {
    if (!note || !specialty || !visitType) return;
    setLoading(true);
    try {
      await onAnalyze({ clinical_note: note, specialty, visit_type: visitType });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center gap-6 py-20">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
          className="w-14 h-14 rounded-full border-4 border-muted border-t-cta"
        />
        <div className="text-center space-y-1">
          <p className="text-lg font-bold text-foreground">Analyzing with AI...</p>
          <p className="text-sm text-muted-foreground">Calling ARC-A backend — creating encounter & coding analysis</p>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="max-w-2xl mx-auto w-full px-4 py-8 space-y-6"
    >
      <div>
        <h2 className="text-xl font-extrabold text-foreground">New Patient Encounter</h2>
        <p className="text-sm text-muted-foreground mt-0.5">Enter clinical details to generate an AI-assisted claim draft.</p>
      </div>

      <div className="booking-card p-6 space-y-5">
        <div className="space-y-2">
          <label className="text-sm font-bold text-foreground flex items-center gap-2">
            <FileText className="w-4 h-4 text-accent" />
            Clinical Note / Encounter Detail
          </label>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Patient presents with chest pain radiating to left arm, onset 2 hours ago. History of hypertension..."
            className="min-h-[130px] bg-background border-border focus:ring-cta focus:border-cta"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-accent" />
              Specialty
            </label>
            <Select onValueChange={setSpecialty}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Select specialty" />
              </SelectTrigger>
              <SelectContent>
                {specialties.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-2">
            <label className="text-sm font-bold text-foreground flex items-center gap-2">
              <CalendarCheck className="w-4 h-4 text-accent" />
              Visit Type
            </label>
            <Select onValueChange={setVisitType}>
              <SelectTrigger className="bg-background">
                <SelectValue placeholder="Select visit type" />
              </SelectTrigger>
              <SelectContent>
                {visitTypes.map((v) => (
                  <SelectItem key={v} value={v}>
                    {v}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="border-2 border-dashed border-border rounded-lg p-6 text-center bg-background cursor-pointer hover:border-cta/50 transition-colors">
          <Upload className="w-7 h-7 mx-auto text-muted-foreground mb-1.5" />
          <p className="text-sm font-medium text-muted-foreground">Drop PDF or image here</p>
          <p className="text-xs text-muted-foreground/70">Optional supporting documentation (demo: not uploaded)</p>
        </div>
      </div>

      <button
        className={`w-full booking-search-bar !py-4 !text-base !rounded-lg text-center ${
          !note || !specialty || !visitType ? "opacity-50 cursor-not-allowed" : ""
        }`}
        disabled={!note || !specialty || !visitType}
        onClick={handleGenerate}
      >
        Generate Claim Draft
      </button>
    </motion.div>
  );
}
