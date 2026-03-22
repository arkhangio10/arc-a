import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  Bot,
  CheckCircle2,
  DollarSign,
  ExternalLink,
  Loader2,
  Shield,
  Star,
  TrendingUp,
} from "lucide-react";
import {
  fetchAgent,
  fetchDashboardSummary,
  fetchNetworkConfig,
  fetchOnchainAgent,
} from "@/lib/arca-api";
import { getApiBaseUrl } from "@/lib/api";

const DEFAULT_AGENT_ID = import.meta.env.VITE_DEFAULT_CODER_AGENT_ID ?? "agent_001";

export default function DashboardPage() {
  const summaryQ = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: fetchDashboardSummary,
  });
  const agentQ = useQuery({
    queryKey: ["agent", DEFAULT_AGENT_ID],
    queryFn: () => fetchAgent(DEFAULT_AGENT_ID),
  });
  const networkQ = useQuery({
    queryKey: ["network-config"],
    queryFn: fetchNetworkConfig,
  });
  const onchainQ = useQuery({
    queryKey: ["agent-onchain", DEFAULT_AGENT_ID],
    queryFn: () => fetchOnchainAgent(DEFAULT_AGENT_ID),
  });

  if (summaryQ.isLoading || agentQ.isLoading || networkQ.isLoading || onchainQ.isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center py-24">
        <Loader2 className="w-10 h-10 animate-spin text-accent" />
      </div>
    );
  }

  if (summaryQ.isError || agentQ.isError || networkQ.isError || onchainQ.isError) {
    return (
      <div className="max-w-lg mx-auto px-4 py-12 text-center text-destructive text-sm">
        Could not load dashboard. Is the API running at {getApiBaseUrl()}?
      </div>
    );
  }

  const summary = summaryQ.data!;
  const agent = agentQ.data!;
  const network = networkQ.data!;
  const onchain = onchainQ.data!;

  const successRate =
    agent.total_jobs > 0 ? Math.min(100, Math.round((agent.successful_validations / agent.total_jobs) * 100)) : 0;

  const stats = [
    { label: "Total encounters", value: summary.total_encounters.toLocaleString(), icon: CheckCircle2, color: "text-accent" },
    { label: "Total claims", value: summary.total_claims.toLocaleString(), icon: TrendingUp, color: "text-success" },
    { label: "Paid claims", value: summary.paid_claims.toLocaleString(), icon: DollarSign, color: "text-cta" },
  ];

  const addressExplorerLink =
    onchain.onchain.agentAddress &&
    onchain.onchain.agentAddress !== "0x0000000000000000000000000000000000000000" &&
    network.address_explorer_base_url
      ? `${network.address_explorer_base_url}${onchain.onchain.agentAddress}`
      : null;

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="max-w-5xl mx-auto w-full px-4 py-8 space-y-6">
      <div className="booking-card p-6 flex items-center gap-5">
        <div className="w-14 h-14 rounded-full bg-accent flex items-center justify-center flex-shrink-0">
          <Bot className="w-7 h-7 text-accent-foreground" />
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-extrabold text-foreground">{agent.name}</h2>
          <p className="text-xs text-muted-foreground font-mono">{agent.agent_id}</p>
          <p className="text-xs text-muted-foreground mt-1">
            API: {getApiBaseUrl()} | {network.chain_name}
          </p>
        </div>
        <div className="text-right flex-shrink-0">
          <div className="flex items-center gap-1 justify-end">
            <Star className="w-4 h-4 text-cta fill-cta" />
            <span className="text-2xl font-extrabold text-foreground">{agent.reputation_score}</span>
          </div>
          <p className="text-xs text-muted-foreground">Reputation</p>
          <p className="text-xs text-muted-foreground">Success ~{successRate}%</p>
        </div>
      </div>

      <div className="grid sm:grid-cols-3 gap-4">
        {stats.map((s) => (
          <div key={s.label} className="booking-card p-5 flex items-center gap-4">
            <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
              <s.icon className={`w-5 h-5 ${s.color}`} />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium">{s.label}</p>
              <p className="text-xl font-extrabold text-foreground">{s.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="booking-card p-6 space-y-4">
          <div>
            <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">Avalanche network</p>
            <h3 className="text-lg font-extrabold text-foreground">{network.chain_name}</h3>
            <p className="text-xs text-muted-foreground">x402 network: {network.x402_network}</p>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Settlement registry</span>
              <span className="font-mono text-xs text-foreground break-all">{network.registries.settlement_registry_address ?? "-"}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Validation registry</span>
              <span className="font-mono text-xs text-foreground break-all">{network.registries.validation_registry_address ?? "-"}</span>
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-muted-foreground">Reputation registry</span>
              <span className="font-mono text-xs text-foreground break-all">{network.registries.reputation_registry_address ?? "-"}</span>
            </div>
          </div>
        </div>

        <div className="booking-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-accent" />
            <div>
              <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">On-chain agent identity</p>
              <h3 className="text-lg font-extrabold text-foreground">{onchain.onchain.exists ? "Registered" : "Missing"}</h3>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div>
              <p className="text-xs text-muted-foreground mb-1">Registry</p>
              <p className="font-mono text-xs break-all">{onchain.registryAddress}</p>
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Agent address</p>
              {addressExplorerLink ? (
                <a
                  href={addressExplorerLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-xs break-all text-accent hover:underline inline-flex items-center gap-1"
                >
                  {onchain.onchain.agentAddress}
                  <ExternalLink className="w-3 h-3" />
                </a>
              ) : (
                <p className="font-mono text-xs break-all">{onchain.onchain.agentAddress}</p>
              )}
            </div>
            <div>
              <p className="text-xs text-muted-foreground mb-1">Metadata URI</p>
              <p className="font-mono text-xs break-all">{onchain.onchain.metadataURI || "-"}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="booking-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="font-bold text-foreground">Top agents (reputation)</h3>
          <p className="text-xs text-muted-foreground">From GET /api/dashboard/summary</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Agent</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Jobs</th>
                <th className="text-right px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Reputation</th>
              </tr>
            </thead>
            <tbody>
              {summary.top_agents.map((a) => (
                <tr key={a.agent_id} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                  <td className="px-6 py-3 font-mono font-bold text-foreground">{a.name}</td>
                  <td className="px-6 py-3 text-muted-foreground">{a.total_jobs}</td>
                  <td className="px-6 py-3 text-right font-bold text-foreground">{a.reputation_score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="booking-card overflow-hidden">
        <div className="px-6 py-4 border-b border-border">
          <h3 className="font-bold text-foreground">Recent audit events</h3>
          <p className="text-xs text-muted-foreground">Latest {summary.recent_events.length} rows</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-left px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Event</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-muted-foreground uppercase">Entity</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-muted-foreground uppercase">When</th>
              </tr>
            </thead>
            <tbody>
              {summary.recent_events.map((e, i) => (
                <tr key={`${e.entity_id}-${i}`} className="border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
                  <td className="px-6 py-3 font-medium text-foreground">{e.event_name}</td>
                  <td className="px-6 py-3 font-mono text-xs text-muted-foreground">
                    {e.entity_type}:{e.entity_id}
                  </td>
                  <td className="px-6 py-3 text-muted-foreground text-xs">{new Date(e.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </motion.div>
  );
}
