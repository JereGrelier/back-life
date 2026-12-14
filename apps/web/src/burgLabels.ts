import type { Burg, World } from "@back-life/shared";

/** Progressive label density when zooming the FMG iframe. */
export type BurgLabelTier = "capital" | "major" | "minor" | "hamlet";

export interface BurgLabel {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly name: string;
  readonly capital: boolean;
  readonly population: number;
  readonly tier: BurgLabelTier;
  /** Zoom factor vs fitted view (1 = fit) at which this label appears. */
  readonly minScale: number;
}

/** Zoom factor vs fitted view (1 = fit) at which a tier becomes visible. */
export function burgLabelMinScale(tier: BurgLabelTier): number {
  switch (tier) {
    case "capital":
      return 2.2;
    case "major":
      return 4.0;
    case "minor":
      return 6.5;
    case "hamlet":
      return 10.0;
  }
}

/** Snapshot for the iframe camera (keep in sync via buildFmgViewerHtml). */
export const BURG_LABEL_TIER_MIN_ZOOM: Record<BurgLabelTier, number> = {
  capital: burgLabelMinScale("capital"),
  major: burgLabelMinScale("major"),
  minor: burgLabelMinScale("minor"),
  hamlet: burgLabelMinScale("hamlet"),
};

/**
 * Capitals always top-tier. Others by FMG burg population units
 * (pre-`populationRate`, typically ~0.1–50 on large maps).
 */
export function burgLabelTier(population: number, capital: boolean): BurgLabelTier {
  if (capital) return "capital";
  const pop = Math.max(0, population);
  if (pop >= 8) return "major";
  if (pop >= 1.5) return "minor";
  return "hamlet";
}

export function buildBurgLabels(world: World): readonly BurgLabel[] {
  return world.burgs.map((b) => toBurgLabel(b));
}

function toBurgLabel(b: Burg): BurgLabel {
  const tier = burgLabelTier(b.population, b.capital);
  return {
    id: b.id,
    x: b.x,
    y: b.y,
    name: b.name,
    capital: b.capital,
    population: b.population,
    tier,
    minScale: burgLabelMinScale(tier),
  };
}

/** Screen-constant font size in SVG user units for a viewBox camera. */
export function burgLabelFontSize(
  viewWidth: number,
  clientWidth: number,
  capital: boolean,
): number {
  const px = capital ? 13 : 11;
  return px * (viewWidth / Math.max(1, clientWidth));
}
