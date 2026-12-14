import type { Burg, World } from "@back-life/shared";
import { burgIconScore, scoreToIconScale } from "./burgIconScale";

/** Score-based silhouette (Approach B). */
export type BurgGlyphTier = "hut" | "house" | "hall" | "keep" | "palace";

/** Score tier or FMG feature flag sprite. */
export type BurgGlyphKey =
  | BurgGlyphTier
  | "port"
  | "temple"
  | "citadel"
  | "walls"
  | "shanty";

/** Coarse culture family — FMG cultures are dynamic, so we bucket. */
export type CultureKit = "nordic" | "meridional" | "steppe" | "generic";

export const CULTURE_KITS: readonly CultureKit[] = [
  "nordic",
  "meridional",
  "steppe",
  "generic",
];

export const BURG_GLYPH_KEYS: readonly BurgGlyphKey[] = [
  "hut",
  "house",
  "hall",
  "keep",
  "palace",
  "port",
  "temple",
  "citadel",
  "walls",
  "shanty",
];

export interface BurgVisual {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly s: number;
  /** Glyph key (flag or score tier). */
  readonly tier: BurgGlyphKey;
  readonly kit: CultureKit;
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

type KitPalette = {
  readonly shade: string;
  readonly face: string;
  readonly roof: string;
  readonly detail: string;
};

const KIT_PALETTE: Record<CultureKit, KitPalette> = {
  generic: { shade: SHADE, face: FACE, roof: ROOF, detail: DETAIL },
  nordic: { shade: "#9aa7b0", face: "#e8eef2", roof: "#6b7c8a", detail: "#3d4a54" },
  meridional: { shade: "#c4a882", face: "#f5ecd8", roof: "#c45c3a", detail: "#6b4a32" },
  steppe: { shade: "#c2b089", face: "#f0e6d0", roof: "#a89060", detail: "#5c4e32" },
};

/**
 * Unit-space shapes (origin = burg point). Draw order: shadow → walls → roof → details → outline.
 */
export const BURG_GLYPH_PARTS: Record<BurgGlyphKey, readonly BurgGlyphPart[]> = {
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
  port: [
    {
      tag: "path",
      d: "M-1.2,0.85 Q0.1,1.1 1.35,0.85 Q0.1,0.58 -1.2,0.85 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    {
      tag: "path",
      d: "M-0.95,0.55 L-0.95,0 L-0.25,-0.3 L-0.25,0.25 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.25,0.25 L-0.25,-0.3 L0.65,0 L0.65,0.55 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M-1.05,0 L-0.25,-0.75 L0.75,0 L-0.25,-0.3 Z",
      fill: ROOF,
    },
    // Quay / pier
    {
      tag: "path",
      d: "M0.55,0.55 L0.55,0.75 L1.35,0.75 L1.35,0.55 Z",
      fill: DETAIL,
      opacity: 0.55,
    },
    {
      tag: "path",
      d: "M1.05,0.75 L1.05,0.95 L1.45,0.95 L1.45,0.75 Z",
      fill: DETAIL,
      opacity: 0.45,
    },
    {
      tag: "rect",
      x: 0.05,
      y: 0.15,
      width: 0.24,
      height: 0.4,
      fill: DETAIL,
      opacity: 0.4,
    },
    {
      tag: "path",
      d: "M-0.95,0.55 L-0.95,0 L-0.25,-0.75 L0.75,0 L0.65,0.55 L1.35,0.55 L1.35,0.75 L0.55,0.75 L0.55,0.55 Z",
      outline: true,
    },
  ],
  temple: [
    {
      tag: "path",
      d: "M-1.15,0.85 Q0.05,1.08 1.2,0.85 Q0.05,0.58 -1.15,0.85 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    {
      tag: "path",
      d: "M-0.9,0.7 L-0.9,0.05 L-0.2,-0.25 L-0.2,0.4 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.2,0.4 L-0.2,-0.25 L0.7,0.05 L0.7,0.7 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M-1.0,0.05 L-0.2,-0.7 L0.8,0.05 L-0.2,-0.25 Z",
      fill: ROOF,
    },
    // Spire
    {
      tag: "path",
      d: "M-0.05,-0.45 L0.15,-1.2 L0.35,-0.45 Z",
      fill: ROOF,
    },
    {
      tag: "rect",
      x: 0.08,
      y: 0.2,
      width: 0.26,
      height: 0.5,
      fill: DETAIL,
      opacity: 0.4,
    },
    {
      tag: "path",
      d: "M-0.9,0.7 L-0.9,0.05 L-0.2,-0.7 L0.15,-1.2 L0.8,0.05 L0.7,0.7 Z",
      outline: true,
    },
  ],
  citadel: [
    {
      tag: "path",
      d: "M-1.25,0.9 Q0.05,1.15 1.35,0.9 Q0.05,0.62 -1.25,0.9 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    {
      tag: "path",
      d: "M-1.0,0.78 L-1.0,-0.2 L-0.2,-0.5 L-0.2,0.45 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.2,0.45 L-0.2,-0.5 L0.85,-0.2 L0.85,0.78 Z",
      fill: FACE,
    },
    // Keep tower
    {
      tag: "path",
      d: "M0.35,-0.2 L0.35,-0.85 L0.55,-0.85 L0.55,-0.55 L0.75,-0.55 L0.75,-0.85 L0.95,-0.85 L0.95,-0.2 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M0.55,-0.2 L0.55,-0.85 L0.75,-1.05 L0.95,-0.85 L0.95,-0.2 Z",
      fill: FACE,
    },
    {
      tag: "rect",
      x: 0.1,
      y: 0.2,
      width: 0.28,
      height: 0.58,
      fill: DETAIL,
      opacity: 0.4,
    },
    {
      tag: "path",
      d: "M-1.0,0.78 L-1.0,-0.2 L-0.2,-0.5 L0.35,-0.2 L0.35,-0.85 L0.55,-0.85 L0.75,-1.05 L0.95,-0.85 L0.95,-0.2 L0.85,0.78 Z",
      outline: true,
    },
  ],
  walls: [
    {
      tag: "path",
      d: "M-1.35,0.88 Q0.05,1.12 1.4,0.88 Q0.05,0.6 -1.35,0.88 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    // Curtain wall ring (low)
    {
      tag: "path",
      d: "M-1.25,0.55 L-1.15,0.35 L1.15,0.35 L1.25,0.55 L1.15,0.7 L-1.15,0.7 Z",
      fill: SHADE,
      opacity: 0.85,
    },
    {
      tag: "path",
      d: "M-0.75,0.45 L-0.75,-0.05 L-0.15,-0.35 L-0.15,0.15 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.15,0.15 L-0.15,-0.35 L0.55,-0.05 L0.55,0.45 Z",
      fill: FACE,
    },
    {
      tag: "path",
      d: "M-0.85,-0.05 L-0.15,-0.85 L0.65,-0.05 L-0.15,-0.35 Z",
      fill: ROOF,
    },
    {
      tag: "rect",
      x: 0.05,
      y: 0.05,
      width: 0.22,
      height: 0.4,
      fill: DETAIL,
      opacity: 0.4,
    },
    {
      tag: "path",
      d: "M-1.25,0.55 L-1.15,0.35 L-0.75,0.35 L-0.75,-0.05 L-0.15,-0.85 L0.65,-0.05 L0.55,0.35 L1.15,0.35 L1.25,0.55 L1.15,0.7 L-1.15,0.7 Z",
      outline: true,
    },
  ],
  shanty: [
    {
      tag: "path",
      d: "M-0.9,0.75 Q0,0.95 0.85,0.75 Q0,0.55 -0.9,0.75 Z",
      fill: SHADOW,
      opacity: 0.22,
    },
    {
      tag: "path",
      d: "M-0.75,0.6 L-0.75,0.15 L-0.1,-0.05 L-0.1,0.4 Z",
      fill: SHADE,
    },
    {
      tag: "path",
      d: "M-0.1,0.4 L-0.1,-0.05 L0.35,0.2 L0.35,0.6 Z",
      fill: FACE,
    },
    // Lean-to roof (asymmetric)
    {
      tag: "path",
      d: "M-0.85,0.15 L-0.1,-0.55 L0.55,0.25 L-0.1,-0.05 Z",
      fill: ROOF,
    },
    {
      tag: "rect",
      x: 0.02,
      y: 0.28,
      width: 0.18,
      height: 0.32,
      fill: DETAIL,
      opacity: 0.35,
    },
    {
      tag: "path",
      d: "M-0.75,0.6 L-0.75,0.15 L-0.1,-0.55 L0.55,0.25 L0.35,0.6 Z",
      outline: true,
    },
  ],
};

const HASH_KITS: readonly CultureKit[] = ["nordic", "meridional", "steppe"];

/** Map dynamic FMG culture → coarse visual kit. */
export function cultureKitFor(
  cultureId: number,
  cultureName: string | undefined,
): CultureKit {
  if (cultureId <= 0) return "generic";
  const name = (cultureName ?? "").toLowerCase();
  if (/nord|norse|slav|viking|baltic|scand|rus/.test(name)) return "nordic";
  if (/mediterr|arab|desert|iber|latin|hellen|greek|pers/.test(name)) return "meridional";
  if (/steppe|nomad|turk|mongol|hun|kazakh|scyth/.test(name)) return "steppe";
  return HASH_KITS[Math.abs(cultureId) % HASH_KITS.length]!;
}

type FlagBurg = Pick<
  Burg,
  "capital" | "citadel" | "temple" | "port" | "walls" | "shanty"
>;

/** Flag priority, else score tier. */
export function burgGlyphKey(burg: FlagBurg, score: number, p95: number): BurgGlyphKey {
  if (burg.capital) return "palace";
  if (burg.citadel) return "citadel";
  if (burg.temple) return "temple";
  if (burg.port) return "port";
  if (burg.walls) return "walls";
  if (burg.shanty) return "shanty";
  return burgGlyphTier(score, p95, false);
}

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

function remapFill(fill: string | undefined, kit: CultureKit): string | undefined {
  if (fill == null) return fill;
  const p = KIT_PALETTE[kit];
  if (fill === SHADE || fill === "#b7ae9e") return p.shade;
  if (fill === FACE || fill === "#f7f2e8") return p.face;
  if (fill === ROOF || fill === "#d9cdb8") return p.roof;
  if (fill === DETAIL || fill === "#5a534a") return p.detail;
  return fill;
}

/** Steepen / flatten roof peak Y in path `d` (unit space). */
function morphRoofPath(d: string, kit: CultureKit): string {
  if (kit === "generic") return d;
  // Peak-ish points: lone Y more negative than -0.5 → push by kit.
  const factor = kit === "nordic" ? 1.18 : kit === "meridional" ? 0.82 : 1.0;
  if (kit === "steppe") {
    // Soften sharp peaks: move extreme Y toward -0.55 via quadratic hint — scale peaks up.
    return d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_m, xs: string, ys: string) => {
      const x = Number(xs);
      const y = Number(ys);
      if (y < -0.55) return `${x},${(y * 0.72).toFixed(3)}`;
      return `${x},${y}`;
    });
  }
  return d.replace(/(-?\d*\.?\d+),(-?\d*\.?\d+)/g, (_m, xs: string, ys: string) => {
    const x = Number(xs);
    const y = Number(ys);
    if (y < -0.45) return `${x},${(y * factor).toFixed(3)}`;
    return `${x},${y}`;
  });
}

function kitAccents(kit: CultureKit): readonly BurgGlyphPart[] {
  if (kit === "nordic") {
    return [
      {
        tag: "rect",
        x: -0.38,
        y: 0.08,
        width: 0.08,
        height: 0.48,
        fill: DETAIL,
        opacity: 0.35,
      },
      {
        tag: "rect",
        x: 0.18,
        y: 0.08,
        width: 0.08,
        height: 0.48,
        fill: DETAIL,
        opacity: 0.35,
      },
    ];
  }
  if (kit === "meridional") {
    return [
      {
        tag: "path",
        d: "M-0.55,0.08 L0.55,0.08 L0.5,0.18 L-0.5,0.18 Z",
        fill: ROOF,
        opacity: 0.55,
      },
    ];
  }
  if (kit === "steppe") {
    return [
      {
        tag: "path",
        d: "M-0.2,-0.15 Q0.05,-0.35 0.3,-0.15 Q0.05,-0.02 -0.2,-0.15 Z",
        fill: ROOF,
        opacity: 0.5,
      },
    ];
  }
  return [];
}

/** Palette + light roof morph + optional accent. Preserves single outline. */
export function applyCultureKit(
  parts: readonly BurgGlyphPart[],
  kit: CultureKit,
): readonly BurgGlyphPart[] {
  if (kit === "generic") return parts;

  const mapped: BurgGlyphPart[] = [];
  let outline: BurgGlyphPart | null = null;

  for (const part of parts) {
    if (part.tag === "path" && part.outline) {
      outline = {
        tag: "path",
        d: morphRoofPath(part.d, kit),
        outline: true,
      };
      continue;
    }
    if (part.tag === "path") {
      // Same morph on every path so outline stays aligned with fills.
      mapped.push({
        tag: "path",
        d: morphRoofPath(part.d, kit),
        fill: remapFill(part.fill, kit),
        opacity: part.opacity,
      });
    } else {
      mapped.push({
        tag: "rect",
        x: part.x,
        y: part.y,
        width: part.width,
        height: part.height,
        fill: remapFill(part.fill, kit),
        opacity: part.opacity,
      });
    }
  }

  for (const accent of kitAccents(kit)) {
    if (accent.tag === "path") {
      mapped.push({
        tag: "path",
        d: accent.d,
        fill: remapFill(accent.fill, kit),
        opacity: accent.opacity,
      });
    } else {
      mapped.push({
        tag: "rect",
        x: accent.x,
        y: accent.y,
        width: accent.width,
        height: accent.height,
        fill: remapFill(accent.fill, kit),
        opacity: accent.opacity,
      });
    }
  }
  if (outline) mapped.push(outline);
  return mapped;
}

export function glyphPartsFor(
  key: BurgGlyphKey,
  kit: CultureKit,
): readonly BurgGlyphPart[] {
  return applyCultureKit(BURG_GLYPH_PARTS[key], kit);
}

/** Precompute all key×kit part sets for iframe injection (`hut-nordic`, …). */
export function allGlyphSymbolParts(): Record<string, readonly BurgGlyphPart[]> {
  const out: Record<string, readonly BurgGlyphPart[]> = {};
  for (const key of BURG_GLYPH_KEYS) {
    for (const kit of CULTURE_KITS) {
      out[`${key}-${kit}`] = glyphPartsFor(key, kit);
    }
  }
  return out;
}

function percentile95(sortedAsc: readonly number[]): number {
  if (sortedAsc.length === 0) return 0;
  const rank = Math.ceil(0.95 * sortedAsc.length);
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, rank - 1));
  return sortedAsc[idx]!;
}

/** Combined Approach A scale + flag/culture silhouette for each burg. */
export function buildBurgVisuals(world: World): readonly BurgVisual[] {
  const stateColor = new Map(world.states.map((s) => [s.id, s.color]));
  const cellById = new Map(world.cells.map((c) => [c.id, c]));
  const cultureNameById = new Map(world.cultures.map((c) => [c.id, c.name]));
  const scored = world.burgs.map((b) => ({
    burg: b,
    score: burgIconScore(b.population, b.wealth, b.capital),
  }));
  const sorted = scored.map((s) => s.score).sort((a, b) => a - b);
  const p95 = percentile95(sorted);

  return scored.map(({ burg, score }) => {
    const cell = cellById.get(burg.cellId);
    const cultureId = cell?.cultureId ?? 0;
    const kit = cultureKitFor(cultureId, cultureNameById.get(cultureId));
    return {
      id: burg.id,
      x: burg.x,
      y: burg.y,
      s: Math.round(scoreToIconScale(score, p95) * 100) / 100,
      tier: burgGlyphKey(burg, score, p95),
      kit,
      color: stateColor.get(burg.stateId) ?? "#6b6358",
    };
  });
}
