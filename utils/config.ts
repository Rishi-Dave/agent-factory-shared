import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import type { AgentConfig } from "../types/agent.js";

/** Load and validate an agent's configuration */
export async function loadAgentConfig(
  configPath: string
): Promise<AgentConfig> {
  const raw = await readFile(configPath, "utf-8");
  const config = JSON.parse(raw) as AgentConfig;

  if (!config.agentId || !config.name || !config.configVersion) {
    throw new Error(
      `Invalid agent config at ${configPath}: missing required fields`
    );
  }

  return config;
}

/** Generate a hash of the root CLAUDE.md conventions section for drift detection */
export async function hashRootConfig(claudeMdPath: string): Promise<string> {
  const content = await readFile(claudeMdPath, "utf-8");
  // Hash the conventions section
  const conventionsMatch = content.match(
    /## Hierarchy & Conventions[\s\S]*?(?=\n## |$)/
  );
  const textToHash = conventionsMatch ? conventionsMatch[0] : content;
  return createHash("sha256").update(textToHash).digest("hex").slice(0, 16);
}

/** Check if an agent's config is in sync with the root CLAUDE.md */
export async function checkConfigDrift(
  agentConfig: AgentConfig,
  claudeMdPath: string
): Promise<{ drifted: boolean; currentHash: string }> {
  const currentHash = await hashRootConfig(claudeMdPath);
  return {
    drifted: agentConfig.rootConfigHash !== currentHash,
    currentHash,
  };
}
