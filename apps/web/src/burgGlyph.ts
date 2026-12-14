import type { World } from "@back-life/shared";
import { burgIconScore, scoreToIconScale } from "./burgIconScale";

/** Discrete settlement silhouette (Approach B + S1 2.5D). */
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
  | {
      readonly tag: "path";
      readonly d: string;
      readonly fill?: string;
      readonly opacity?: number;
      /** Single outer stroke that inherits state color from `<use>`. */
      readonly outline?: true;
    }
  | {
      readonly tag: "rect";
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly fill?: string;
      readonly opacity?: number;
    };

/** Cream palette baked into symbols (iframe map, not shell tokens). */
const SHADOW = "#1c1914";
const SHADE = "#b7ae9e";
const FACE = "#f7f2e8";
const ROOF = "#d9cdb8";
const DETAIL = "#5a534a";

/**
 * Unit-space shapes (origin = burg point). Draw order: shadow → walls → roof → details → outline.
 * Filled faces must not inherit stroke (set stroke=none in renderer); one outline path does.
 */
export const BURG_GLYPH_PARTS: Record<BurgGlyphTier, readonly BurgGlyphPart[]> = {
  hut: [
    {
      tag: "path",
      d: "M-0.85,0.72 Q0.05,0.98 0.9,0.72 Q0.05,0.5 -0.85,0.72 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    {
      tag: "path",
      d: "M-0.7,0.65 L-0.7,0.05 L-0.15,-0.28 L-0.15,0.32 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.15,0.32 L-0.15,-0.28 L0.55,0.05 L0.55,0.65 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M-0.8,0.05 L-0.15,-0.72 L0.65,0.05 L-0.15,-0.28 Z",
      fill: ROOF,
    },
    {
      tag: "rect",
      x: -0.05,
      y: 0.22,
      width: 0.22,
      height: 0.43,
      fill: DETAIL,
      opacity: 0.4,
    },
    {
      tag: "path",
      d: "M-0.7,0.65 L-0.7,0.05 L-0.15,-0.72 L0.65,0.05 L0.55,0.65 Z",
      outline: true,
    },
  ],
  house: [
    {
      tag: "path",
      d: "M-1.05,0.78 Q0.05,1.05 1.1,0.78 Q0.05,0.52 -1.05,0.78 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    {
      tag: "path",
      d: "M-0.95,0.7 L-0.95,0 L-0.2,-0.35 L-0.2,0.35 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.2,0.35 L-0.2,-0.35 L0.75,0 L0.75,0.7 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M-1.05,0 L-0.2,-0.95 L0.85,0 L-0.2,-0.35 Z",
      fill: ROOF,
    },
    {
      tag: "rect",
      x: 0.05,
      y: 0.18,
      width: 0.28,
      height: 0.52,
      fill: DETAIL,
      opacity: 0.4,
    },
    {
      tag: "rect",
      x: -0.75,
      y: 0.12,
      width: 0.28,
      height: 0.28,
      fill: DETAIL,
      opacity: 0.35,
    },
    {
      tag: "path",
      d: "M-0.95,0.7 L-0.95,0 L-0.2,-0.95 L0.85,0 L0.75,0.7 Z",
      outline: true,
    },
  ],
  hall: [
    {
      tag: "path",
      d: "M-1.4,0.82 Q0.05,1.12 1.45,0.82 Q0.05,0.55 -1.4,0.82 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    {
      tag: "path",
      d: "M-1.25,0.72 L-1.25,-0.05 L-0.35,-0.4 L-0.35,0.35 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.35,0.35 L-0.35,-0.4 L1.05,-0.05 L1.05,0.72 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M-1.4,-0.05 L-0.35,-1.05 L1.2,-0.05 L-0.35,-0.4 Z",
      fill: ROOF,
    },
    {
      tag: "rect",
      x: 0.15,
      y: 0.12,
      width: 0.32,
      height: 0.6,
      fill: DETAIL,
      opacity: 0.4,
    },
    {
      tag: "rect",
      x: -1.0,
      y: 0.08,
      width: 0.28,
      height: 0.28,
      fill: DETAIL,
      opacity: 0.35,
    },
    {
      tag: "rect",
      x: 0.55,
      y: 0.08,
      width: 0.28,
      height: 0.28,
      fill: DETAIL,
      opacity: 0.35,
    },
    {
      tag: "path",
      d: "M-1.25,0.72 L-1.25,-0.05 L-0.35,-1.05 L1.2,-0.05 L1.05,0.72 Z",
      outline: true,
    },
  ],
  keep: [
    {
      tag: "path",
      d: "M-1.15,0.88 Q0.05,1.12 1.2,0.88 Q0.05,0.62 -1.15,0.88 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    {
      tag: "path",
      d: "M-0.95,0.78 L-0.95,-0.15 L-0.25,-0.45 L-0.25,0.45 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.25,0.45 L-0.25,-0.45 L0.75,-0.15 L0.75,0.78 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M-1.0,-0.15 L-1.0,-0.55 L-0.7,-0.55 L-0.7,-0.35 L-0.45,-0.35 L-0.45,-0.55 L-0.15,-0.55 L-0.15,-0.45 L-0.25,-0.45 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.25,-0.45 L-0.1,-0.55 L0.15,-0.55 L0.15,-0.35 L0.4,-0.35 L0.4,-0.55 L0.65,-0.55 L0.65,-0.35 L0.85,-0.35 L0.75,-0.15 Z",
      fill: FACE,
    },
    {
      tag: "rect",
      x: 0.05,
      y: 0.2,
      width: 0.28,
      height: 0.58,
      fill: DETAIL,
      opacity: 0.4,
    },
    {
      tag: "path",
      d: "M-0.95,0.78 L-0.95,-0.15 L-1.0,-0.15 L-1.0,-0.55 L-0.7,-0.55 L-0.7,-0.35 L-0.45,-0.35 L-0.45,-0.55 L-0.1,-0.55 L0.15,-0.55 L0.15,-0.35 L0.4,-0.35 L0.4,-0.55 L0.65,-0.55 L0.85,-0.35 L0.75,-0.15 L0.75,0.78 Z",
      outline: true,
    },
  ],
  palace: [
    {
      tag: "path",
      d: "M-1.75,0.92 Q0.05,1.2 1.85,0.92 Q0.05,0.62 -1.75,0.92 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    {
      tag: "path",
      d: "M-1.55,0.8 L-1.55,0.05 L-0.95,-0.25 L-0.95,0.5 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.95,0.5 L-0.95,-0.25 L-0.45,0.05 L-0.45,0.8 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M-1.65,0.05 L-0.95,-0.75 L-0.35,0.05 L-0.95,-0.25 Z",
      fill: ROOF,
    },
    {
      tag: "path",
      d: "M-0.45,0.8 L-0.45,0.05 L0.15,-0.25 L0.15,0.5 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M0.15,0.5 L0.15,-0.25 L0.75,0.05 L0.75,0.8 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M-0.55,0.05 L0.15,-0.95 L0.85,0.05 L0.15,-0.25 Z",
      fill: ROOF,
    },
    {
      tag: "path",
      d: "M-0.12,-0.55 L0.15,-1.25 L0.42,-0.55 Z",
      fill: ROOF,
    },
    {
      tag: "path",
      d: "M0.75,0.8 L0.75,0.05 L1.25,-0.25 L1.25,0.5 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M1.25,0.5 L1.25,-0.25 L1.7,0.05 L1.7,0.8 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M0.65,0.05 L1.25,-0.75 L1.8,0.05 L1.25,-0.25 Z",
      fill: ROOF,
    },
    {
      tag: "rect",
      x: 0.28,
      y: 0.18,
      width: 0.32,
      height: 0.62,
      fill: DETAIL,
      opacity: 0.4,
    },
    {
      tag: "path",
      d: "M-1.55,0.8 L-1.55,0.05 L-0.95,-0.75 L-0.55,0.05 L0.15,-1.25 L0.85,0.05 L1.25,-0.75 L1.8,0.05 L1.7,0.8 Z",
      outline: true,
    },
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
