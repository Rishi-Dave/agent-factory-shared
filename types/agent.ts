/**
 * Core agent type definitions for the Agent Factory.
 * These types define the contract for all sub-agents.
 */

/** Configuration stored in each agent's agent.config.json */
export interface AgentConfig {
  /** Unique identifier for the agent */
  agentId: string;
  /** Human-readable name */
  name: string;
  /** One-line description of the agent's purpose */
  description: string;
  /** Semantic version of the agent config */
  configVersion: string;
  /** Hash of root CLAUDE.md conventions section for drift detection */
  rootConfigHash: string;
  /** Schedule for automated execution (null = manual only) */
  schedule: AgentSchedule | null;
  /** Other agents this agent depends on */
  dependencies: string[];
  /** ISO 8601 timestamp of when this config was created */
  createdAt: string;
  /** ISO 8601 timestamp of last config update */
  updatedAt: string;
}

/** Schedule configuration for launchd plist generation */
export interface AgentSchedule {
  /** Frequency of execution */
  frequency: "hourly" | "daily" | "weekly";
  /** Hour of day (0-23) for daily/weekly schedules */
  hour?: number;
  /** Minute of hour (0-59) */
  minute?: number;
  /** Day of week (0=Sunday, 6=Saturday) for weekly schedules */
  weekday?: number;
}

/** Agent manifest describing capabilities, used for MCP registry */
export interface AgentManifest {
  /** Unique identifier */
  agentId: string;
  /** Human-readable name */
  name: string;
  /** What this agent does */
  description: string;
  /** Tools/capabilities this agent provides */
  capabilities: string[];
  /** MCP tools this agent uses */
  mcpTools: string[];
  /** Config version */
  configVersion: string;
}

/** Runtime status of an agent */
export interface AgentStatus {
  /** Agent identifier */
  agentId: string;
  /** Current state */
  state: "idle" | "running" | "error" | "unknown";
  /** ISO 8601 timestamp of last execution */
  lastRun: string | null;
  /** Result of last execution */
  lastResult: "success" | "partial" | "failure" | null;
  /** ISO 8601 timestamp of when this status was reported */
  reportedAt: string;
}
