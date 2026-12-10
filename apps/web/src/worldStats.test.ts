import type { World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import { buildWorldStats } from "./worldStats";

const world: World = {
  meta: {
    fmgVersion: "1",
    mapName: "t",
    graphWidth: 10,
    graphHeight: 10,
    populationRate: 1000,
    year: 3,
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
      x: 0,
      y: 0,
      population: 2.5,
      capital: true,
      wealth: 1,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
    },
  ],
  states: [
    { id: 1, name: "S", color: "#a00", capitalBurgId: 1, wealth: 42.4, expansionism: 1 },
  ],
  events: [
    { id: "1", year: 2, kind: "war", title: "old", body: "", payload: {} },
    { id: "2", year: 3, kind: "info", title: "now", body: "", payload: {} },
    { id: "3", year: 3, kind: "war", title: "now war", body: "", payload: {} },
  ],
  mapSvg: null,
    routes: [],
    cellRoutes: {},
  cultures: [],
};

describe("buildWorldStats", () => {
  it("aggregates pop, wealth, year events, wars", () => {
    const stats = buildWorldStats(world);
    expect(stats.urbanPopulationDisplay.replace(/\s/g, "")).toBe("2500");
    expect(stats.totalStateWealth).toBe(42);
    expect(stats.yearEventCount).toBe(2);
    expect(stats.warCount).toBe(2);
  });
});
