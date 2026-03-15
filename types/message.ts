/**
 * Message and status report types for inter-agent communication.
 */

/** Status report written after each agent execution */
export interface StatusReport {
  /** Agent identifier */
  agentId: string;
  /** Unique run identifier (UUID v4) */
  runId: string;
  /** ISO 8601 timestamp of report creation */
  timestamp: string;
  /** Config version at time of execution */
  configVersion: string;
  /** Overall result */
  result: "success" | "partial" | "failure";
  /** Human-readable summary of what was accomplished */
  summary: string;
  /** File paths created or modified */
  artifacts: string[];
  /** Execution duration in milliseconds */
  durationMs: number;
  /** Error messages, if any */
  errors: string[];
  /** Recommended follow-up actions */
  nextActions: string[];
}

/** Message passed between agents via MCP messaging tools */
export interface AgentMessage {
  /** Unique message identifier (UUID v4) */
  id: string;
  /** Sender agent ID */
  from: string;
  /** Recipient agent ID (or "*" for broadcast) */
  to: string;
  /** Message priority */
  priority: "low" | "normal" | "high";
  /** ISO 8601 timestamp */
  timestamp: string;
  /** Message payload */
  payload: MessagePayload;
}

/** Payload types for agent messages */
export interface MessagePayload {
  /** Type discriminator */
  type: "request" | "response" | "notification" | "error";
  /** Subject line */
  subject: string;
  /** Message body (freeform) */
  body: string;
  /** Optional structured data */
  data?: Record<string, unknown>;
}

/** Aggregated status dashboard */
export interface StatusDashboard {
  /** ISO 8601 timestamp of when this dashboard was generated */
  generatedAt: string;
  /** Total number of registered agents */
  totalAgents: number;
  /** Counts by last result */
  summary: {
    healthy: number;
    degraded: number;
    failing: number;
    unknown: number;
  };
  /** Per-agent status */
  agents: AgentHealthSummary[];
}

/** Health summary for a single agent */
export interface AgentHealthSummary {
  agentId: string;
  name: string;
  lastRun: string | null;
  lastResult: "success" | "partial" | "failure" | null;
  /** Whether the agent has reported within its expected schedule */
  onSchedule: boolean;
  /** Number of consecutive failures */
  consecutiveFailures: number;
}
