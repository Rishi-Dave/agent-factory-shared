import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import type { StatusReport, StatusDashboard, AgentHealthSummary } from "../types/message.js";

/** Aggregates status reports into a dashboard summary */
export class StatusAggregator {
  private statusDir: string;

  constructor(statusDir: string) {
    this.statusDir = statusDir;
  }

  /** Generate a dashboard summary from all status reports */
  async summarize(): Promise<StatusDashboard> {
    const reports = await this.loadAllReports();
    const latestByAgent = this.getLatestByAgent(reports);
    const agents: AgentHealthSummary[] = [];

    for (const [agentId, report] of Object.entries(latestByAgent)) {
      const agentReports = reports
        .filter((r) => r.agentId === agentId)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp));

      let consecutiveFailures = 0;
      for (const r of agentReports) {
        if (r.result === "failure") consecutiveFailures++;
        else break;
      }

      agents.push({
        agentId,
        name: agentId,
        lastRun: report.timestamp,
        lastResult: report.result,
        onSchedule: true, // Would check against agent.config.json schedule
        consecutiveFailures,
      });
    }

    const healthy = agents.filter((a) => a.lastResult === "success").length;
    const degraded = agents.filter((a) => a.lastResult === "partial").length;
    const failing = agents.filter((a) => a.lastResult === "failure").length;
    const unknown = agents.filter((a) => a.lastResult === null).length;

    return {
      generatedAt: new Date().toISOString(),
      totalAgents: agents.length,
      summary: { healthy, degraded, failing, unknown },
      agents,
    };
  }

  /** Load all status report files */
  private async loadAllReports(): Promise<StatusReport[]> {
    const reports: StatusReport[] = [];
    try {
      const files = await readdir(this.statusDir);
      for (const file of files) {
        if (!file.endsWith(".json")) continue;
        try {
          const raw = await readFile(join(this.statusDir, file), "utf-8");
          reports.push(JSON.parse(raw) as StatusReport);
        } catch {
          // Skip invalid files
        }
      }
    } catch {
      // Status directory may not exist yet
    }
    return reports;
  }

  /** Get the most recent report for each agent */
  private getLatestByAgent(
    reports: StatusReport[]
  ): Record<string, StatusReport> {
    const latest: Record<string, StatusReport> = {};
    for (const report of reports) {
      const existing = latest[report.agentId];
      if (!existing || report.timestamp > existing.timestamp) {
        latest[report.agentId] = report;
      }
    }
    return latest;
  }
}
