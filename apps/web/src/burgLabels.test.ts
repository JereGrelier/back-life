import { describe, expect, it } from "vitest";
import {
  buildBurgLabels,
  burgLabelFontSize,
  burgLabelMinScale,
  burgLabelTier,
} from "./burgLabels";
import type { World } from "@back-life/shared";

const world: World = {
  meta: {
    fmgVersion: "1",
    mapName: "t",
    graphWidth: 100,
    graphHeight: 80,
    populationRate: 1000,
    year: 0,
    seed: "t",
    mapSeed: "t",
  },
  cells: [],
  burgs: [
    {
      id: 1,
      name: "Capitalis",
      cellId: 1,
      stateId: 1,
      x: 10,
      y: 10,
      population: 3,
      capital: true,
      wealth: 30,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
    },
    {
      id: 2,
      name: "BigTown",
      cellId: 2,
      stateId: 1,
      x: 20,
      y: 20,
      population: 12,
      capital: false,
      wealth: 120,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
    },
    {
      id: 3,
      name: "MidVille",
      cellId: 3,
      stateId: 1,
      x: 30,
      y: 30,
      population: 2,
      capital: false,
      wealth: 20,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
    },
    {
      id: 4,
      name: "Tiny",
      cellId: 4,
      stateId: 1,
      x: 40,
      y: 40,
      population: 0.2,
      capital: false,
      wealth: 2,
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

describe("burgLabelTier", () => {
  it("ranks capital above population", () => {
    expect(burgLabelTier(0.1, true)).toBe("capital");
    expect(burgLabelTier(12, false)).toBe("major");
    expect(burgLabelTier(2, false)).toBe("minor");
    expect(burgLabelTier(0.2, false)).toBe("hamlet");
  });
});

describe("burgLabelMinScale", () => {
  it("opens denser tiers only when zoomed further", () => {
    expect(burgLabelMinScale("capital")).toBeGreaterThan(1);
    expect(burgLabelMinScale("capital")).toBeLessThan(burgLabelMinScale("major"));
    expect(burgLabelMinScale("major")).toBeLessThan(burgLabelMinScale("minor"));
    expect(burgLabelMinScale("minor")).toBeLessThan(burgLabelMinScale("hamlet"));
  });
});

describe("burgLabelFontSize", () => {
  it("grows in SVG units as the viewBox narrows (screen-constant)", () => {
    expect(burgLabelFontSize(500, 1000, false)).toBeCloseTo(5.5);
    expect(burgLabelFontSize(1000, 1000, true)).toBe(13);
  });
});

describe("buildBurgLabels", () => {
  it("maps burgs with tiers", () => {
    const labels = buildBurgLabels(world);
    expect(labels).toHaveLength(4);
    expect(labels[0]).toMatchObject({
      name: "Capitalis",
      tier: "capital",
      minScale: burgLabelMinScale("capital"),
    });
    expect(labels[1]).toMatchObject({ name: "BigTown", tier: "major" });
    expect(labels[2]).toMatchObject({ name: "MidVille", tier: "minor" });
    expect(labels[3]).toMatchObject({ name: "Tiny", tier: "hamlet" });
  });
});
