import type { ColdNpc, Person, World } from "@back-life/shared";

export interface YearCheckpoint {
  readonly year: number;
  readonly world: World;
  readonly agents: readonly Person[];
  readonly roster: readonly ColdNpc[];
  readonly rngState: number;
}

const DEFAULT_CAPACITY = 60;

/** Ring buffer of yearly checkpoints (mapSvg stripped to save memory). */
export function createSnapshotRing(capacity = DEFAULT_CAPACITY) {
  let items: YearCheckpoint[] = [];
  const max = Math.max(2, capacity);

  return {
    push(
      world: World,
      agents: readonly Person[],
      rngState: number,
      roster: readonly ColdNpc[] = [],
    ): void {
      const year = world.meta.year;
      const slim: YearCheckpoint = {
        year,
        world: { ...world, mapSvg: null },
        agents,
        roster,
        rngState: rngState >>> 0,
      };
      const without = items.filter((c) => c.year !== year);
      without.push(slim);
      if (without.length > max) {
        items = without.slice(without.length - max);
      } else {
        items = without;
      }
    },
    /** Drop checkpoints after `year` (branch truncation after seek). */
    truncateAfter(year: number): void {
      items = items.filter((c) => c.year <= year);
    },
    list(): readonly YearCheckpoint[] {
      return items;
    },
    minYear(): number | null {
      return items.length === 0 ? null : items[0]!.year;
    },
    maxYear(): number | null {
      return items.length === 0 ? null : items[items.length - 1]!.year;
    },
    get(year: number): YearCheckpoint | null {
      return items.find((c) => c.year === year) ?? null;
    },
    clear(): void {
      items = [];
    },
    /** Replace ring contents (e.g. hydrate from IndexedDB). Keeps capacity. */
    hydrate(checkpoints: readonly YearCheckpoint[]): void {
      const sorted = [...checkpoints].sort((a, b) => a.year - b.year);
      items = sorted.length > max ? sorted.slice(sorted.length - max) : sorted;
    },
    /** Restore world, reattaching display SVG from a live baseline when needed. */
    restore(
      year: number,
      mapSvg: string | null,
    ): {
      world: World;
      agents: readonly Person[];
      roster: readonly ColdNpc[];
      rngState: number;
    } | null {
      const hit = items.find((c) => c.year === year);
      if (!hit) return null;
      return {
        world: { ...hit.world, mapSvg: hit.world.mapSvg ?? mapSvg },
        agents: hit.agents,
        roster: hit.roster ?? [],
        rngState: hit.rngState,
      };
    },
  };
}

export type SnapshotRing = ReturnType<typeof createSnapshotRing>;
