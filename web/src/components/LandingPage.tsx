import { motion } from "framer-motion";
import { ArrowRight, BarChart3, Brain, FileCheck, Shield, Stethoscope, Zap } from "lucide-react";

const features = [
  {
    icon: Brain,
    title: "AI Precision",
    desc: "Model-assisted coding suggestions with denial-risk prediction before submission.",
  },
  {
    icon: Zap,
    title: "Avalanche Payments",
    desc: "Programmable USDC payment challenges and fast attestation on Avalanche Fuji.",
  },
  {
    icon: Shield,
    title: "On-chain Trust",
    desc: "Finalization, validation, and agent reputation can all be anchored on-chain.",
  },
];

const whyCards = [
  { icon: Stethoscope, title: "Cleaner claims, faster", desc: "AI reviews encounter notes and suggests accurate codes in seconds." },
  { icon: FileCheck, title: "Reduce denials", desc: "Denial risk scoring catches issues before the claim is finalized." },
  { icon: BarChart3, title: "Full transparency", desc: "Each step leaves an auditable trail for reviewers and judges." },
];

export default function LandingPage({ onStart }: { onStart: () => void }) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="booking-header">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <span className="text-xl font-extrabold text-primary-foreground tracking-tight">ARC-A</span>
          <div className="flex items-center gap-3">
            <button className="text-primary-foreground/80 hover:text-primary-foreground text-sm font-medium transition-colors">
              Help
            </button>
            <button className="border border-primary-foreground/30 text-primary-foreground text-sm font-medium px-4 py-1.5 rounded hover:bg-primary-foreground/10 transition-colors">
              Sign in
            </button>
            <button className="booking-search-bar !py-1.5 !px-4 !text-sm" onClick={onStart}>
              Launch demo
            </button>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 pb-2">
          <div className="flex gap-1">
            {["Claims", "Payments", "Analytics", "Agents"].map((tab, i) => (
              <button
                key={tab}
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                  i === 0
                    ? "border border-primary-foreground text-primary-foreground bg-primary-foreground/10"
                    : "text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/5"
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 pt-6 pb-16">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <h1 className="text-3xl sm:text-[42px] font-extrabold text-primary-foreground leading-tight mb-2">
              Autonomous Revenue Cycle Agent
            </h1>
            <p className="text-lg text-primary-foreground/75 mb-8 max-w-xl">
              AI-assisted healthcare claims with programmable payments and Avalanche-backed trust.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="bg-cta p-1 rounded-lg flex items-center gap-1 max-w-2xl cursor-pointer"
            onClick={onStart}
          >
            <div className="flex-1 bg-card rounded-md px-4 py-3 flex items-center gap-3">
              <Stethoscope className="w-5 h-5 text-muted-foreground" />
              <span className="text-muted-foreground text-sm">Enter encounter details to generate a claim...</span>
            </div>
            <button className="bg-cta hover-cta transition-colors text-cta-foreground font-bold px-6 py-3 rounded-md flex items-center gap-2 text-sm">
              Start claim analysis
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      </header>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.35 }}
        className="max-w-6xl mx-auto px-4 -mt-8 w-full"
      >
        <div className="grid sm:grid-cols-3 gap-4">
          {features.map((f, i) => (
            <div key={i} className="booking-card p-5 flex items-start gap-4">
              <div className="w-10 h-10 rounded-lg bg-accent/10 flex items-center justify-center flex-shrink-0">
                <f.icon className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h3 className="font-bold text-foreground text-sm mb-0.5">{f.title}</h3>
                <p className="text-xs text-muted-foreground leading-relaxed">{f.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </motion.div>

      <section className="max-w-6xl mx-auto px-4 py-12 w-full">
        <h2 className="text-xl font-extrabold text-foreground mb-1">Why ARC-A?</h2>
        <p className="text-sm text-muted-foreground mb-6">Healthcare claim review, reimagined for Avalanche builders.</p>
        <div className="grid sm:grid-cols-3 gap-4">
          {whyCards.map((c, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.5 + i * 0.1 }}
              className="booking-card p-6 space-y-3"
            >
              <c.icon className="w-8 h-8 text-accent" />
              <h3 className="font-bold text-foreground">{c.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{c.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 pb-12 w-full">
        <div className="booking-card overflow-hidden flex flex-col sm:flex-row">
          <div className="flex-1 p-6 sm:p-8 space-y-3">
            <span className="text-xs font-bold text-accent uppercase tracking-wider">Powered by Avalanche</span>
            <h3 className="text-lg font-bold text-foreground">Compliance-aware, AI-native financial workflows</h3>
            <p className="text-sm text-muted-foreground">
              ARC-A turns claim preparation, validation, and payment into a verifiable agent workflow.
            </p>
            <button className="booking-search-bar !rounded-md" onClick={onStart}>
              Get started
            </button>
          </div>
          <div className="w-full sm:w-64 bg-accent/5 flex items-center justify-center p-8">
            <div className="w-24 h-24 rounded-full bg-accent/10 flex items-center justify-center">
              <Shield className="w-12 h-12 text-accent" />
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        ARC-A · Autonomous Revenue Cycle Agent · Powered by Avalanche
      </footer>
    </div>
  );
}
