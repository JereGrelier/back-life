import type { World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import { BURG_GLYPH_PARTS, buildBurgVisuals, burgGlyphTier } from "./burgGlyph";

describe("burgGlyphTier", () => {
  it("forces palace for capitals", () => {
    expect(burgGlyphTier(0.1, 10, true)).toBe("palace");
  });

  it("opens denser silhouettes as score rises", () => {
    expect(burgGlyphTier(0.5, 10, false)).toBe("hut");
    expect(burgGlyphTier(2.5, 10, false)).toBe("house");
    expect(burgGlyphTier(5, 10, false)).toBe("hall");
    expect(burgGlyphTier(8, 10, false)).toBe("keep");
  });
});

describe("BURG_GLYPH_PARTS", () => {
  const tiers = ["hut", "house", "hall", "keep", "palace"] as const;

  it("defines every tier with at least one shape", () => {
    for (const tier of tiers) {
      expect(BURG_GLYPH_PARTS[tier].length).toBeGreaterThan(0);
    }
  });

  it("uses 2.5D stacks: ≥4 parts, fills, one outline, opacity per tier", () => {
    for (const tier of tiers) {
      const parts = BURG_GLYPH_PARTS[tier];
      expect(parts.length).toBeGreaterThanOrEqual(4);
      const outlines = parts.filter((p) => p.tag === "path" && p.outline === true);
      expect(outlines).toHaveLength(1);
      const filled = parts.filter((p) => !(p.tag === "path" && p.outline));
      expect(filled.every((p) => p.fill != null && p.fill.length > 0)).toBe(true);
      expect(parts.some((p) => p.opacity != null)).toBe(true);
    }
  });
});

describe("buildBurgVisuals", () => {
  it("attaches scale, tier, and state color", () => {
    const world: World = {
      meta: {
        fmgVersion: "1",
        mapName: "t",
        graphWidth: 10,
        graphHeight: 10,
        populationRate: 1000,
        year: 0,
        seed: "t",
        mapSeed: "t",
      },
      cells: [],
      burgs: [
        {
          id: 1,
          name: "Tiny",
          cellId: 1,
          stateId: 1,
          x: 1,
          y: 1,
          population: 0.5,
          capital: false,
          wealth: 1,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
        },
        {
          id: 2,
          name: "Cap",
          cellId: 2,
          stateId: 1,
          x: 5,
          y: 5,
          population: 25,
          capital: true,
          wealth: 90,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
        },
      ],
      states: [
        {
          id: 1,
          name: "A",
          color: "#c44",
          capitalBurgId: 2,
          wealth: 10,
          expansionism: 1,
        },
      ],
      events: [],
      cultures: [],
      mapSvg: null,
    routes: [],
    cellRoutes: {},
    };

    const visuals = buildBurgVisuals(world);
    expect(visuals).toHaveLength(2);
    expect(visuals[0]?.tier).toBe("hut");
    expect(visuals[1]?.tier).toBe("palace");
    expect(visuals[1]?.color).toBe("#c44");
    expect(visuals[1]!.s).toBeGreaterThan(visuals[0]!.s);
  });
});
