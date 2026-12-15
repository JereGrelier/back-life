import type { Burg, World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import {
  BURG_GLYPH_KEYS,
  BURG_GLYPH_PARTS,
  CULTURE_KITS,
  allGlyphSymbolParts,
  applyCultureKit,
  buildBurgVisuals,
  burgGlyphKey,
  burgGlyphTier,
  cultureKitFor,
  glyphPartsFor,
} from "./burgGlyph";

const baseFlags = {
  capital: false,
  citadel: false,
  temple: false,
  port: false,
  walls: false,
  shanty: false,
} as const;

function flags(partial: Partial<Burg>): FlagBurg {
  return { ...baseFlags, ...partial };
}

type FlagBurg = Pick<
  Burg,
  "capital" | "citadel" | "temple" | "port" | "walls" | "shanty"
>;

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

describe("burgGlyphKey", () => {
  it("prefers capital over citadel", () => {
    expect(burgGlyphKey(flags({ capital: true, citadel: true }), 1, 10)).toBe("palace");
  });

  it("maps each flag alone", () => {
    expect(burgGlyphKey(flags({ citadel: true }), 1, 10)).toBe("citadel");
    expect(burgGlyphKey(flags({ temple: true }), 1, 10)).toBe("temple");
    expect(burgGlyphKey(flags({ port: true }), 1, 10)).toBe("port");
    expect(burgGlyphKey(flags({ walls: true }), 1, 10)).toBe("walls");
    expect(burgGlyphKey(flags({ shanty: true }), 1, 10)).toBe("shanty");
  });

  it("falls back to score tier without flags", () => {
    expect(burgGlyphKey(flags({}), 8, 10)).toBe("keep");
    expect(burgGlyphKey(flags({}), 0.5, 10)).toBe("hut");
  });
});

describe("cultureKitFor", () => {
  it("returns generic for missing culture", () => {
    expect(cultureKitFor(0, undefined)).toBe("generic");
    expect(cultureKitFor(-1, "Norse")).toBe("generic");
  });

  it("matches name keywords", () => {
    expect(cultureKitFor(1, "Norse Folk")).toBe("nordic");
    expect(cultureKitFor(2, "Mediterranean")).toBe("meridional");
    expect(cultureKitFor(3, "Steppe Nomads")).toBe("steppe");
  });

  it("hashes stably when name has no keyword", () => {
    const a = cultureKitFor(42, "Riverfolk");
    const b = cultureKitFor(42, "Riverfolk");
    expect(a).toBe(b);
    expect(["nordic", "meridional", "steppe"]).toContain(a);
  });
});

describe("BURG_GLYPH_PARTS", () => {
  it("defines every key with 2.5D contract", () => {
    for (const key of BURG_GLYPH_KEYS) {
      const parts = BURG_GLYPH_PARTS[key];
      expect(parts.length).toBeGreaterThanOrEqual(4);
      const outlines = parts.filter((p) => p.tag === "path" && p.outline === true);
      expect(outlines).toHaveLength(1);
      const filled = parts.filter((p) => !(p.tag === "path" && p.outline));
      expect(filled.every((p) => p.fill != null && p.fill.length > 0)).toBe(true);
      expect(parts.some((p) => p.opacity != null)).toBe(true);
    }
  });
});

describe("applyCultureKit", () => {
  it("keeps a single outline after kit morph", () => {
    for (const key of BURG_GLYPH_KEYS) {
      for (const kit of CULTURE_KITS) {
        const parts = glyphPartsFor(key, kit);
        const outlines = parts.filter((p) => p.tag === "path" && p.outline === true);
        expect(outlines).toHaveLength(1);
        const filled = parts.filter((p) => !(p.tag === "path" && p.outline));
        expect(filled.every((p) => p.fill != null && p.fill.length > 0)).toBe(true);
      }
    }
  });

  it("is identity for generic", () => {
    expect(applyCultureKit(BURG_GLYPH_PARTS.hut, "generic")).toBe(BURG_GLYPH_PARTS.hut);
  });
});

describe("allGlyphSymbolParts", () => {
  it("covers every key×kit pair", () => {
    const all = allGlyphSymbolParts();
    expect(Object.keys(all)).toHaveLength(BURG_GLYPH_KEYS.length * CULTURE_KITS.length);
    expect(all["port-nordic"]?.length).toBeGreaterThan(0);
  });
});

describe("buildBurgVisuals", () => {
  it("attaches scale, tier, kit, and state color", () => {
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
      cells: [
        {
          id: 1,
          biome: 1,
          biomeColor: "#000",
          stateId: 1,
          burgId: 1,
          cultureId: 0,
          pop: 1,
          habitability: 1,
          x: 1,
          y: 1,
        },
        {
          id: 2,
          biome: 1,
          biomeColor: "#000",
          stateId: 1,
          burgId: 2,
          cultureId: 1,
          pop: 1,
          habitability: 1,
          x: 5,
          y: 5,
        },
        {
          id: 3,
          biome: 1,
          biomeColor: "#000",
          stateId: 1,
          burgId: 3,
          cultureId: 1,
          pop: 1,
          habitability: 1,
          x: 3,
          y: 3,
        },
      ],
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
        {
          id: 3,
          name: "Harbor",
          cellId: 3,
          stateId: 1,
          x: 3,
          y: 3,
          population: 4,
          capital: false,
          wealth: 20,
          port: true,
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
      cultures: [{ id: 1, name: "Norse", color: "#445566" }],
      mapSvg: null,
      routes: [],
      cellRoutes: {},
    };

    const visuals = buildBurgVisuals(world);
    expect(visuals).toHaveLength(3);
    expect(visuals[0]?.tier).toBe("hut");
    expect(visuals[0]?.kit).toBe("generic");
    expect(visuals[1]?.tier).toBe("palace");
    expect(visuals[1]?.kit).toBe("nordic");
    expect(visuals[1]?.color).toBe("#c44");
    expect(visuals[1]!.s).toBeGreaterThan(visuals[0]!.s);
    expect(visuals[2]?.tier).toBe("port");
    expect(visuals[2]?.kit).toBe("nordic");
  });
});
