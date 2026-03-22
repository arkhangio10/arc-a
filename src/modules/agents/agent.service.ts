import { PrismaClient } from "@prisma/client";
import { AppError } from "../../lib/errors.js";

export class AgentService {
  constructor(private readonly prisma: PrismaClient) {}

  async getAgent(agentId: string) {
    const agent = await this.prisma.agentProfile.findUnique({ where: { agentId } });
    if (!agent) throw new AppError("AGENT_NOT_FOUND", "Agent not found", 404);
    return agent;
  }

  async getReputation(agentId: string) {
    await this.getAgent(agentId);
    const events = await this.prisma.agentReputationEvent.findMany({
      where: { agentId },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    const agent = await this.prisma.agentProfile.findUniqueOrThrow({ where: { agentId } });
    return { agent, events };
  }
}
