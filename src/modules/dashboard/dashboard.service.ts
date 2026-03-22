import { ClaimValidationStatus, PrismaClient } from "@prisma/client";

export class DashboardService {
  constructor(private readonly prisma: PrismaClient) {}

  async summary() {
    const [
      totalEncounters,
      totalClaims,
      paidClaims,
      pendingValidations,
      avgDenialAgg,
      topAgents,
      recentAudit,
    ] = await Promise.all([
      this.prisma.encounter.count(),
      this.prisma.claim.count(),
      this.prisma.claim.count({ where: { paymentStatus: "paid" } }),
      this.prisma.claim.count({
        where: { validationStatus: ClaimValidationStatus.pending },
      }),
      this.prisma.claim.aggregate({ _avg: { denialRiskScore: true } }),
      this.prisma.agentProfile.findMany({
        orderBy: { reputationScore: "desc" },
        take: 5,
      }),
      this.prisma.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 10 }),
    ]);

    return {
      total_encounters: totalEncounters,
      total_claims: totalClaims,
      paid_claims: paidClaims,
      pending_validations: pendingValidations,
      avg_denial_risk: avgDenialAgg._avg.denialRiskScore ?? 0,
      top_agents: topAgents.map((a) => ({
        agent_id: a.agentId,
        name: a.name,
        reputation_score: a.reputationScore,
        total_jobs: a.totalJobs,
      })),
      recent_events: recentAudit.map((e) => ({
        entity_type: e.entityType,
        entity_id: e.entityId,
        event_name: e.eventName,
        created_at: e.createdAt.toISOString(),
      })),
    };
  }
}
