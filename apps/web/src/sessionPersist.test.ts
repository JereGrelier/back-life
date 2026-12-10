import type { World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFS,
  parseSession,
  serializeSession,
  type SessionSnapshot,
} from "./sessionPersist";

const world: World = {
  meta: {
    fmgVersion: "1",
    mapName: "t",
    graphWidth: 10,
    graphHeight: 10,
    populationRate: 1000,
    year: 2,
    seed: "t",
    mapSeed: "t",
  },
  cells: [
    {
      id: 0,
      biome: 1,
      biomeColor: "#ccc",
      stateId: 1,
      burgId: 0,
      cultureId: 0,
      pop: 1,
      habitability: 50,
      x: 1,
      y: 1,
    },
  ],
  burgs: [],
  states: [{ id: 1, name: "A", color: "#a00", capitalBurgId: 0, wealth: 1, expansionism: 1 }],
  cultures: [],
  events: [],
  mapSvg: null,
    routes: [],
    cellRoutes: {},
};

describe("sessionPersist", () => {
  it("roundtrips snapshot with agents + follow", () => {
    const snapshot: SessionSnapshot = {
      prefs: DEFAULT_PREFS,
      world,
      agents: [],
      follow: null,
      rngState: 99,
    };
    const again = parseSession(serializeSession(snapshot));
    expect(again).not.toBeNull();
    expect(again!.world.meta.year).toBe(2);
    expect(again!.prefs.heatmapEnabled).toBe(true);
    expect(again!.agents).toEqual([]);
    expect(again!.follow).toBeNull();
    expect(again!.rngState).toBe(99);
  });

  it("accepts legacy world-only JSON", () => {
    const legacy = JSON.stringify({ prefs: DEFAULT_PREFS, world });
    const again = parseSession(legacy);
    expect(again).not.toBeNull();
    expect(again!.agents).toEqual([]);
  });

  it("rejects garbage", () => {
    expect(parseSession("{")).toBeNull();
    expect(parseSession("{}")).toBeNull();
  });
});
