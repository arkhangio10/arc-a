import { Check } from "lucide-react";
import type { AppStep } from "@/types/arca";

const steps: { key: AppStep; label: string }[] = [
  { key: "intake", label: "Encounter" },
  { key: "review", label: "Claim Review" },
  { key: "payment", label: "Payment" },
  { key: "validation", label: "Validation" },
  { key: "dashboard", label: "Dashboard" },
];

const stepIndex = (s: AppStep) => steps.findIndex((x) => x.key === s);

export default function ProgressBar({ current }: { current: AppStep }) {
  if (current === "landing") return null;
  const ci = stepIndex(current);

  return (
    <div className="w-full max-w-3xl mx-auto py-4 px-4">
      <div className="flex items-center justify-between">
        {steps.map((s, i) => {
          const done = i < ci;
          const active = i === ci;
          return (
            <div key={s.key} className="flex items-center flex-1 last:flex-none">
              <div className="flex flex-col items-center gap-1.5">
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-colors
                    ${done ? "bg-cta text-cta-foreground" : ""}
                    ${active ? "bg-primary-foreground text-primary ring-2 ring-primary-foreground/30" : ""}
                    ${!done && !active ? "bg-primary-foreground/20 text-primary-foreground/60" : ""}
                  `}
                >
                  {done ? <Check className="w-3.5 h-3.5" /> : i + 1}
                </div>
                <span className={`text-[11px] font-medium whitespace-nowrap ${active ? "text-primary-foreground" : "text-primary-foreground/60"}`}>
                  {s.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className={`flex-1 h-0.5 mx-2 mt-[-1rem] rounded ${i < ci ? "bg-cta" : "bg-primary-foreground/20"}`} />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
