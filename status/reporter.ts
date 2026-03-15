import { writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type { StatusReport } from "../types/message.js";

/** Writes status reports to the status directory after each agent execution */
export class StatusReporter {
  private statusDir: string;

  constructor(statusDir: string) {
    this.statusDir = statusDir;
  }

  /** Create and write a status report */
  async report(
    data: Omit<StatusReport, "runId" | "timestamp">
  ): Promise<StatusReport> {
    const report: StatusReport = {
      ...data,
      runId: randomUUID(),
      timestamp: new Date().toISOString(),
    };

    await mkdir(this.statusDir, { recursive: true });
    const date = new Date().toISOString().split("T")[0];
    const fileName = `${report.agentId}-${date}.json`;
    const filePath = join(this.statusDir, fileName);
    await writeFile(filePath, JSON.stringify(report, null, 2), "utf-8");

    return report;
  }
}
