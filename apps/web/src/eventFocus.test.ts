import type { SimEvent, World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import { resolveEventFocus } from "./eventFocus";

const world: World = {
  meta: {
    fmgVersion: "t",
    mapName: "T",
    graphWidth: 100,
    graphHeight: 100,
    populationRate: 1000,
    year: 1,
    seed: "s",
    mapSeed: "m",
  },
  cells: [
    {
      id: 7,
      biome: 4,
      biomeColor: "#c8d68f",
      stateId: 1,
      burgId: 0,
      cultureId: 0,
      pop: 1,
      habitability: 50,
      x: 40,
      y: 50,
    },
  ],
  burgs: [
    {
      id: 2,
      name: "Cap",
      cellId: 1,
      stateId: 1,
      x: 10,
      y: 20,
      population: 3,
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
    {
      id: 1,
      name: "A",
      color: "#f00",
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

describe("resolveEventFocus", () => {
  it("prefers cellId coordinates", () => {
    const event: SimEvent = {
      id: "1-1",
      year: 1,
      kind: "border_shift",
      title: "Border", body: "",
      payload: { cellId: 7, from: 2, to: 1 },
    };
    expect(resolveEventFocus(event, world, 1)).toEqual({
      x: 40,
      y: 50,
      label: "Border",
      token: 1,
    });
  });

  it("falls back to state capital", () => {
    const event: SimEvent = {
      id: "1-2",
      year: 1,
      kind: "boom",
      title: "Boom", body: "",
      payload: { stateId: 1 },
    };
    expect(resolveEventFocus(event, world, 2)).toEqual({
      x: 10,
      y: 20,
      label: "Boom",
      token: 2,
    });
  });

  it("returns null without location payload", () => {
    const event: SimEvent = {
      id: "1-3",
      year: 1,
      kind: "famine",
      title: "Famine", body: "",
      payload: {},
    };
    expect(resolveEventFocus(event, world, 3)).toBeNull();
  });
});
