import type { World } from "@back-life/shared";
import { burgIconScore, scoreToIconScale } from "./burgIconScale";

/** Discrete settlement silhouette (Approach B). */
export type BurgGlyphTier = "hut" | "house" | "hall" | "keep" | "palace";

export interface BurgVisual {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly s: number;
  readonly tier: BurgGlyphTier;
  readonly color: string;
}

export type BurgGlyphPart =
  | { readonly tag: "path"; readonly d: string; readonly opacity?: number }
  | {
      readonly tag: "rect";
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly opacity?: number;
    };

/**
 * Unit-space shapes (origin = burg point). Rendered via createElementNS.
 */
export const BURG_GLYPH_PARTS: Record<BurgGlyphTier, readonly BurgGlyphPart[]> = {
  hut: [
    { tag: "path", d: "M-0.9,0.7 L-0.9,0.05 L0,-0.85 L0.9,0.05 L0.9,0.7 Z" },
    { tag: "rect", x: -0.18, y: 0.2, width: 0.36, height: 0.5 },
  ],
  house: [
    { tag: "path", d: "M-1.15,0.75 L-1.15,0 L0,-1 L1.15,0 L1.15,0.75 Z" },
    { tag: "rect", x: -0.22, y: 0.15, width: 0.44, height: 0.6 },
    { tag: "rect", x: -0.75, y: 0.15, width: 0.28, height: 0.28, opacity: 0.55 },
  ],
  hall: [
    { tag: "path", d: "M-1.55,0.8 L-1.55,0 L0,-1.05 L1.55,0 L1.55,0.8 Z" },
    { tag: "rect", x: -0.25, y: 0.1, width: 0.5, height: 0.7 },
    { tag: "rect", x: -1.05, y: 0.12, width: 0.3, height: 0.3, opacity: 0.55 },
    { tag: "rect", x: 0.75, y: 0.12, width: 0.3, height: 0.3, opacity: 0.55 },
  ],
  keep: [
    {
      tag: "path",
      d: "M-1.2,0.85 L-1.2,-0.15 L-0.85,-0.15 L-0.85,-0.55 L-0.35,-0.55 L-0.35,-0.15 L0.35,-0.15 L0.35,-0.55 L0.85,-0.55 L0.85,-0.15 L1.2,-0.15 L1.2,0.85 Z",
    },
    { tag: "rect", x: -0.22, y: 0.15, width: 0.44, height: 0.7 },
  ],
  palace: [
    {
      tag: "path",
      d: "M-1.9,0.9 L-1.9,0.05 L-1.2,-0.85 L-0.5,0.05 L-0.5,-0.35 L0.5,-0.35 L0.5,0.05 L1.2,-0.85 L1.9,0.05 L1.9,0.9 Z",
    },
    { tag: "path", d: "M-0.35,-0.35 L0,-1.25 L0.35,-0.35 Z" },
    { tag: "rect", x: -0.28, y: 0.15, width: 0.56, height: 0.75 },
  ],
};

export function burgGlyphTier(
  score: number,
  p95: number,
  capital: boolean,
): BurgGlyphTier {
  if (capital) return "palace";
  const t = p95 > 0 ? score / p95 : 0;
  if (t >= 0.72) return "keep";
  if (t >= 0.42) return "hall";
  if (t >= 0.18) return "house";
  return "hut";
}

function percentile95(sortedAsc: readonly number[]): number {
  if (sortedAsc.length === 0) return 0;
  const rank = Math.ceil(0.95 * sortedAsc.length);
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, rank - 1));
  return sortedAsc[idx]!;
}

/** Combined Approach A scale + B silhouette for each burg. */
export function buildBurgVisuals(world: World): readonly BurgVisual[] {
  const stateColor = new Map(world.states.map((s) => [s.id, s.color]));
  const scored = world.burgs.map((b) => ({
    burg: b,
    score: burgIconScore(b.population, b.wealth, b.capital),
  }));
  const sorted = scored.map((s) => s.score).sort((a, b) => a - b);
  const p95 = percentile95(sorted);

  return scored.map(({ burg, score }) => ({
    id: burg.id,
    x: burg.x,
    y: burg.y,
    s: Math.round(scoreToIconScale(score, p95) * 100) / 100,
    tier: burgGlyphTier(score, p95, burg.capital),
    color: stateColor.get(burg.stateId) ?? "#6b6358",
  }));
}
