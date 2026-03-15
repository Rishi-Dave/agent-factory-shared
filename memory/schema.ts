import type { MemoryStoreSchema, MemoryEntry } from "../types/memory.js";

const VALID_ENTRY_TYPES = ["observation", "decision", "learning", "error", "context"] as const;

/** Validates a memory store schema object */
export function validateMemoryStore(data: unknown): data is MemoryStoreSchema {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  return (
    obj.version === "1.0.0" &&
    typeof obj.agentId === "string" &&
    typeof obj.createdAt === "string" &&
    typeof obj.updatedAt === "string" &&
    Array.isArray(obj.entries) &&
    obj.entries.every((e: unknown) => validateMemoryEntry(e))
  );
}

/** Validates a single memory entry */
export function validateMemoryEntry(data: unknown): data is MemoryEntry {
  if (!data || typeof data !== "object") return false;
  const obj = data as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.timestamp === "string" &&
    typeof obj.type === "string" &&
    (VALID_ENTRY_TYPES as readonly string[]).includes(obj.type as string) &&
    typeof obj.content === "string" &&
    Array.isArray(obj.tags) &&
    obj.tags.every((t: unknown) => typeof t === "string") &&
    typeof obj.metadata === "object" &&
    obj.metadata !== null
  );
}

/** Creates an empty memory store for a given agent */
export function createEmptyStore(agentId: string): MemoryStoreSchema {
  const now = new Date().toISOString();
  return {
    version: "1.0.0",
    agentId,
    createdAt: now,
    updatedAt: now,
    entries: [],
  };
}
