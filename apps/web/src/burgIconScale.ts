import type { World } from "@back-life/shared";

export interface BurgIconScale {
  readonly id: number;
  /** Multiplier vs FMG base icon size (1 = export default). */
  readonly s: number;
}

const BASE_EM = 1.2;
const MIN_S = 0.75;
const MAX_S = 2.25;

function percentile95(sortedAsc: readonly number[]): number {
  if (sortedAsc.length === 0) return 0;
  const rank = Math.ceil(0.95 * sortedAsc.length);
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, rank - 1));
  return sortedAsc[idx]!;
}

/** Importance score from urban size, coffers, and capital status. */
export function burgIconScore(
  population: number,
  wealth: number,
  capital: boolean,
): number {
  const pop = Math.sqrt(Math.max(0, population));
  const coffers = Math.sqrt(Math.max(0, wealth));
  return pop * 2 + coffers * 0.45 + (capital ? 3 : 0);
}

/** Map score → scale using p95 as the soft ceiling. */
export function scoreToIconScale(score: number, p95: number): number {
  if (!(p95 > 0)) return 1;
  const t = Math.min(1, Math.max(0, score / p95));
  return MIN_S + t * (MAX_S - MIN_S);
}

export function buildBurgIconScales(world: World): readonly BurgIconScale[] {
  const scored = world.burgs.map((b) => ({
    id: b.id,
    score: burgIconScore(b.population, b.wealth, b.capital),
  }));
  const sorted = scored.map((s) => s.score).sort((a, b) => a - b);
  const p95 = percentile95(sorted);
  return scored.map((s) => ({
    id: s.id,
    s: Math.round(scoreToIconScale(s.score, p95) * 100) / 100,
  }));
}

/** Absolute `<use>` size in em for a scale multiplier. */
export function burgIconSizeEm(scale: number): number {
  return BASE_EM * Math.max(0.2, scale);
}

/**
 * Extra translate so a resized icon stays centered when the parent group
 * already applies `translate(-0.6em,-0.6em)` for the base 1.2em size.
 */
export function burgIconCenterNudgeEm(scale: number): number {
  return -0.6 * (Math.max(0.2, scale) - 1);
}
