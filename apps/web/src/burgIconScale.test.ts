import type { World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import {
  buildBurgIconScales,
  burgIconCenterNudgeEm,
  burgIconScore,
  burgIconSizeEm,
  scoreToIconScale,
} from "./burgIconScale";

describe("burgIconScore", () => {
  it("ranks capital and richer burgs higher", () => {
    expect(burgIconScore(2, 5, true)).toBeGreaterThan(burgIconScore(2, 5, false));
    expect(burgIconScore(20, 5, false)).toBeGreaterThan(burgIconScore(2, 5, false));
    expect(burgIconScore(2, 40, false)).toBeGreaterThan(burgIconScore(2, 5, false));
  });
});

describe("scoreToIconScale", () => {
  it("maps p95 to max and zero-ish to min", () => {
    expect(scoreToIconScale(10, 10)).toBeCloseTo(2.25);
    expect(scoreToIconScale(0, 10)).toBeCloseTo(0.75);
    expect(scoreToIconScale(5, 10)).toBeCloseTo(1.5);
  });
});

describe("burgIconSizeEm / center nudge", () => {
  it("keeps base size centered at scale 1", () => {
    expect(burgIconSizeEm(1)).toBeCloseTo(1.2);
    expect(burgIconCenterNudgeEm(1)).toBeCloseTo(0);
  });

  it("nudges larger icons so parent -0.6em centering still holds", () => {
    expect(burgIconSizeEm(2)).toBeCloseTo(2.4);
    expect(burgIconCenterNudgeEm(2)).toBeCloseTo(-0.6);
  });
});

describe("buildBurgIconScales", () => {
  it("emits one scale per burg in 0.75..2.25", () => {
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
          name: "A",
          cellId: 1,
          stateId: 1,
          x: 1,
          y: 1,
          population: 1,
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
          name: "B",
          cellId: 2,
          stateId: 1,
          x: 2,
          y: 2,
          population: 30,
          capital: true,
          wealth: 80,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
        },
      ],
      states: [],
      events: [],
      cultures: [],
      mapSvg: null,
    routes: [],
    cellRoutes: {},
    };

    const scales = buildBurgIconScales(world);
    expect(scales).toHaveLength(2);
    expect(scales[0]!.s).toBeGreaterThanOrEqual(0.75);
    expect(scales[1]!.s).toBeGreaterThan(scales[0]!.s);
    expect(scales[1]!.s).toBeLessThanOrEqual(2.25);
  });
});
