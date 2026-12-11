import { createIdbKv, createMemoryKv, type KvStore } from "../kvStore";

export interface CachedSettlement {
  readonly cacheKey: string;
  readonly svg: string;
  readonly geojson: unknown;
  readonly degradedFlags: readonly string[];
}

const MEMORY_FALLBACK = createMemoryKv();

function store(): KvStore {
  if (typeof indexedDB === "undefined") return MEMORY_FALLBACK;
  try {
    return createIdbKv();
  } catch {
    return MEMORY_FALLBACK;
  }
}

function isCachedSettlement(value: unknown): value is CachedSettlement {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.cacheKey === "string" &&
    typeof v.svg === "string" &&
    Array.isArray(v.degradedFlags)
  );
}

export async function readSettlementCache(cacheKey: string): Promise<CachedSettlement | null> {
  try {
    const raw = await store().get(cacheKey);
    if (!isCachedSettlement(raw)) return null;
    if (raw.cacheKey !== cacheKey) return null;
    return raw;
  } catch {
    return null;
  }
}

export async function writeSettlementCache(entry: CachedSettlement): Promise<void> {
  try {
    await store().set(entry.cacheKey, entry);
  } catch {
    // Cache is best-effort — generation still works without persistence.
  }
}
