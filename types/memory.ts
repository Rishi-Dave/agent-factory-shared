/**
 * Memory type definitions for persistent cross-agent memory.
 * Each agent has its own memory file; global.json holds shared entries.
 */

/** Top-level structure of a memory JSON file */
export interface MemoryStoreSchema {
  /** Schema version */
  version: "1.0.0";
  /** Agent that owns this memory file (or "global" for shared) */
  agentId: string;
  /** ISO 8601 timestamp of file creation */
  createdAt: string;
  /** ISO 8601 timestamp of last modification */
  updatedAt: string;
  /** Memory entries */
  entries: MemoryEntry[];
}

/** A single memory entry */
export interface MemoryEntry {
  /** Unique identifier (UUID v4) */
  id: string;
  /** ISO 8601 timestamp of when this entry was created */
  timestamp: string;
  /** Category of memory */
  type: MemoryEntryType;
  /** The actual content of the memory */
  content: string;
  /** Searchable tags */
  tags: string[];
  /** Additional metadata */
  metadata: MemoryMetadata;
}

/** Categories for memory entries */
export type MemoryEntryType =
  | "observation"
  | "decision"
  | "learning"
  | "error"
  | "context";

/** Metadata attached to a memory entry */
export interface MemoryMetadata {
  /** Agent that originally created this entry (for shared/copied entries) */
  sourceAgent?: string;
  /** Confidence level 0-1 */
  confidence?: number;
  /** Time-to-live in seconds; null = permanent */
  ttl?: number | null;
  /** Placeholder for future vector search integration */
  embeddings?: number[];
}

/** Filters for querying memory entries */
export interface MemoryQueryFilters {
  /** Filter by entry type */
  type?: MemoryEntryType;
  /** Filter by tags (entries must have ALL specified tags) */
  tags?: string[];
  /** Only entries after this ISO 8601 timestamp */
  after?: string;
  /** Only entries before this ISO 8601 timestamp */
  before?: string;
  /** Maximum number of entries to return */
  limit?: number;
}

/** Result of a cross-agent memory query */
export interface MemoryQueryResult {
  /** Agent ID the entry belongs to */
  agentId: string;
  /** The matching entry */
  entry: MemoryEntry;
  /** Text match relevance score (0-1) */
  relevance: number;
}
