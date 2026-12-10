import type { Seed } from "./world.js";

export interface Rng {
  next(): number;
  nextInt(maxExclusive: number): number;
  chance(probability: number): boolean;
  /** Opaque Mulberry32 state for checkpoint / session restore. */
  getState(): number;
  setState(state: number): void;
}

/** Mulberry32 — fast deterministic PRNG from a 32-bit seed. */
export function createRng(seed: Seed): Rng {
  let state = hashSeed(seed) >>> 0;

  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  return {
    next,
    nextInt(maxExclusive: number): number {
      if (maxExclusive <= 0) return 0;
      return Math.floor(next() * maxExclusive);
    },
    chance(probability: number): boolean {
      return next() < probability;
    },
    getState(): number {
      return state >>> 0;
    },
    setState(nextState: number): void {
      state = nextState >>> 0;
    },
  };
}

function hashSeed(seed: Seed): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
