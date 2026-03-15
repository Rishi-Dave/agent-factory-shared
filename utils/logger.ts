import { appendFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_PRIORITY: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

/** Structured JSON logger that writes to the centralized logs directory */
export class Logger {
  private logDir: string;
  private agentId: string;
  private minLevel: LogLevel;

  constructor(logDir: string, agentId: string, minLevel?: LogLevel) {
    this.logDir = logDir;
    this.agentId = agentId;
    this.minLevel = minLevel ?? (process.env.LOG_LEVEL as LogLevel) ?? "info";
  }

  async debug(message: string, data?: Record<string, unknown>): Promise<void> {
    await this.log("debug", message, data);
  }

  async info(message: string, data?: Record<string, unknown>): Promise<void> {
    await this.log("info", message, data);
  }

  async warn(message: string, data?: Record<string, unknown>): Promise<void> {
    await this.log("warn", message, data);
  }

  async error(message: string, data?: Record<string, unknown>): Promise<void> {
    await this.log("error", message, data);
  }

  private async log(
    level: LogLevel,
    message: string,
    data?: Record<string, unknown>
  ): Promise<void> {
    if (LEVEL_PRIORITY[level] < LEVEL_PRIORITY[this.minLevel]) return;

    const entry = {
      timestamp: new Date().toISOString(),
      level,
      agentId: this.agentId,
      message,
      ...(data ? { data } : {}),
    };

    const line = JSON.stringify(entry) + "\n";

    // Write to console
    if (level === "error") {
      process.stderr.write(line);
    } else {
      process.stdout.write(line);
    }

    // Write to file
    try {
      await mkdir(this.logDir, { recursive: true });
      const date = new Date().toISOString().split("T")[0];
      const logFile = join(this.logDir, `${this.agentId}-${date}.jsonl`);
      await appendFile(logFile, line, "utf-8");
    } catch {
      // Don't crash on log write failure
    }
  }
}
