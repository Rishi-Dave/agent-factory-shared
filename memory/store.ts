import { readFile, writeFile, mkdir } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import type {
  MemoryStoreSchema,
  MemoryEntry,
  MemoryEntryType,
  MemoryMetadata,
  MemoryQueryFilters,
  MemoryQueryResult,
} from "../types/memory.js";
import { validateMemoryStore, createEmptyStore } from "./schema.js";

/** File-backed persistent memory store for the Agent Factory */
export class MemoryStore {
  private memoryDir: string;

  constructor(memoryDir: string) {
    this.memoryDir = memoryDir;
  }

  /** Write a new memory entry for an agent */
  async write(
    agentId: string,
    entry: {
      type: MemoryEntryType;
      content: string;
      tags?: string[];
      metadata?: Partial<MemoryMetadata>;
    }
  ): Promise<MemoryEntry> {
    const store = await this.loadOrCreate(agentId);
    const newEntry: MemoryEntry = {
      id: randomUUID(),
      timestamp: new Date().toISOString(),
      type: entry.type,
      content: entry.content,
      tags: entry.tags ?? [],
      metadata: {
        sourceAgent: agentId,
        ...entry.metadata,
      },
    };
    store.entries.push(newEntry);
    store.updatedAt = new Date().toISOString();
    await this.save(agentId, store);
    return newEntry;
  }

  /** Read memory entries for an agent with optional filters */
  async read(
    agentId: string,
    filters?: MemoryQueryFilters
  ): Promise<MemoryEntry[]> {
    const store = await this.loadOrCreate(agentId);
    return this.applyFilters(store.entries, filters);
  }

  /** Search across all agent memories by text content */
  async query(
    searchText: string,
    options?: { agentIds?: string[]; limit?: number }
  ): Promise<MemoryQueryResult[]> {
    const agentIds = options?.agentIds ?? (await this.listAgentIds());
    const results: MemoryQueryResult[] = [];
    const searchLower = searchText.toLowerCase();

    for (const agentId of agentIds) {
      const store = await this.loadOrCreate(agentId);
      for (const entry of store.entries) {
        const contentLower = entry.content.toLowerCase();
        if (contentLower.includes(searchLower)) {
          // Simple relevance: ratio of search text length to content length
          const relevance = Math.min(
            1,
            searchText.length / entry.content.length
          );
          results.push({ agentId, entry, relevance });
        }
      }
    }

    results.sort((a, b) => b.relevance - a.relevance);
    return options?.limit ? results.slice(0, options.limit) : results;
  }

  /** Copy entries from one agent's memory to another (or to global) */
  async share(
    fromAgentId: string,
    toAgentId: string,
    entryIds: string[]
  ): Promise<number> {
    const sourceStore = await this.loadOrCreate(fromAgentId);
    const targetStore = await this.loadOrCreate(toAgentId);

    const entriesToShare = sourceStore.entries.filter((e) =>
      entryIds.includes(e.id)
    );

    for (const entry of entriesToShare) {
      const sharedEntry: MemoryEntry = {
        ...entry,
        id: randomUUID(),
        metadata: {
          ...entry.metadata,
          sourceAgent: fromAgentId,
        },
      };
      targetStore.entries.push(sharedEntry);
    }

    if (entriesToShare.length > 0) {
      targetStore.updatedAt = new Date().toISOString();
      await this.save(toAgentId, targetStore);
    }

    return entriesToShare.length;
  }

  /** Remove expired (TTL) entries from an agent's memory */
  async prune(agentId: string, olderThanMs?: number): Promise<number> {
    const store = await this.loadOrCreate(agentId);
    const now = Date.now();
    const originalCount = store.entries.length;

    store.entries = store.entries.filter((entry) => {
      // Remove by TTL
      if (entry.metadata.ttl != null) {
        const entryAge = now - new Date(entry.timestamp).getTime();
        if (entryAge > entry.metadata.ttl * 1000) return false;
      }
      // Remove by age
      if (olderThanMs != null) {
        const entryAge = now - new Date(entry.timestamp).getTime();
        if (entryAge > olderThanMs) return false;
      }
      return true;
    });

    const removed = originalCount - store.entries.length;
    if (removed > 0) {
      store.updatedAt = new Date().toISOString();
      await this.save(agentId, store);
    }
    return removed;
  }

  /** List all agent IDs that have memory files */
  private async listAgentIds(): Promise<string[]> {
    const { readdir } = await import("node:fs/promises");
    try {
      const files = await readdir(this.memoryDir);
      return files
        .filter((f) => f.endsWith(".json"))
        .map((f) => f.replace(".json", ""));
    } catch {
      return [];
    }
  }

  /** Load an agent's memory store, or create an empty one */
  private async loadOrCreate(agentId: string): Promise<MemoryStoreSchema> {
    const filePath = this.getFilePath(agentId);
    try {
      const raw = await readFile(filePath, "utf-8");
      const data = JSON.parse(raw);
      if (validateMemoryStore(data)) return data;
      // Invalid schema — return empty store (preserves file on next save)
      return createEmptyStore(agentId);
    } catch {
      return createEmptyStore(agentId);
    }
  }

  /** Save an agent's memory store to disk */
  private async save(
    agentId: string,
    store: MemoryStoreSchema
  ): Promise<void> {
    await mkdir(this.memoryDir, { recursive: true });
    const filePath = this.getFilePath(agentId);
    await writeFile(filePath, JSON.stringify(store, null, 2), "utf-8");
  }

  /** Get the file path for an agent's memory file */
  private getFilePath(agentId: string): string {
    return join(this.memoryDir, `${agentId}.json`);
  }

  /** Apply query filters to a list of entries */
  private applyFilters(
    entries: MemoryEntry[],
    filters?: MemoryQueryFilters
  ): MemoryEntry[] {
    if (!filters) return entries;

    let result = entries;

    if (filters.type) {
      result = result.filter((e) => e.type === filters.type);
    }
    if (filters.tags && filters.tags.length > 0) {
      result = result.filter((e) =>
        filters.tags!.every((tag) => e.tags.includes(tag))
      );
    }
    if (filters.after) {
      const after = new Date(filters.after).getTime();
      result = result.filter((e) => new Date(e.timestamp).getTime() > after);
    }
    if (filters.before) {
      const before = new Date(filters.before).getTime();
      result = result.filter((e) => new Date(e.timestamp).getTime() < before);
    }
    if (filters.limit) {
      result = result.slice(0, filters.limit);
    }

    return result;
  }
}
