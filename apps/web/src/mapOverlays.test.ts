import type { Person, World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import {
  buildBurgBadges,
  buildCohortPins,
  buildFrontierDots,
  buildRoutePolylines,
} from "./mapOverlays";

const world: World = {
  meta: {
    fmgVersion: "t",
    mapName: "T",
    graphWidth: 100,
    graphHeight: 100,
    populationRate: 1000,
    year: 3,
    seed: "s",
    mapSeed: "m",
  },
  cells: [
    {
      id: 10,
      biome: 4,
      biomeColor: "#c8d68f",
      stateId: 1,
      burgId: 0,
      cultureId: 0,
      pop: 1,
      habitability: 50,
      x: 15,
      y: 15,
    },
  ],
  burgs: [
    {
      id: 1,
      name: "Cap",
      cellId: 1,
      stateId: 1,
      x: 10,
      y: 10,
      population: 4,
      capital: true,
      wealth: 1,
      port: true,
      walls: true,
      citadel: false,
      plaza: false,
      temple: false,
      shanty: false,
    },
    {
      id: 2,
      name: "Town",
      cellId: 2,
      stateId: 2,
      x: 40,
      y: 40,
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
  ],
  states: [],
  cultures: [],
  events: [
    {
      id: "3-1",
      year: 3,
      kind: "war",
      title: "War",
      body: "",
      payload: { cellId: 10, attacker: 1, defender: 2 },
    },
    {
      id: "2-1",
      year: 2,
      kind: "border_shift",
      title: "Old",
      body: "",
      payload: { cellId: 10 },
    },
  ],
  mapSvg: null,
  routes: [
    {
      id: 7,
      group: "roads",
      name: "R",
      points: [
        { x: 0, y: 0, cellId: 1 },
        { x: 5, y: 5, cellId: 2 },
      ],
    },
  ],
  cellRoutes: {},
};

const agents: Person[] = [
  {
    id: 100,
    name: "A",
    burgId: 1,
    age: 30,
    cultureId: 0,
    needs: { food: 1, safety: 1, belonging: 1, status: 1 },
    agenda: "stay",
    ties: [],
    job: "farmer",
    purse: 1,
    inventory: [],
  },
  {
    id: 101,
    name: "B",
    burgId: 1,
    age: 30,
    cultureId: 0,
    needs: { food: 1, safety: 1, belonging: 1, status: 1 },
    agenda: "stay",
    ties: [],
    job: "smith",
    purse: 1,
    inventory: [],
  },
];

describe("buildCohortPins", () => {
  it("aggregates agents by burg and marks follow", () => {
    expect(buildCohortPins(world, agents, { personIds: [100], burgId: null })).toEqual([
      { burgId: 1, x: 10, y: 10, count: 2, followed: true },
    ]);
  });

  it("includes followed burg with zero agents", () => {
    expect(buildCohortPins(world, [], { personIds: [], burgId: 2 })).toEqual([
      { burgId: 2, x: 40, y: 40, count: 0, followed: true },
    ]);
  });
});

describe("buildBurgBadges", () => {
  it("keeps port/fort burgs only", () => {
    expect(buildBurgBadges(world)).toEqual([
      { burgId: 1, x: 10, y: 10, port: true, fort: true },
    ]);
  });
});

describe("buildFrontierDots", () => {
  it("uses current-year war/border_shift cellIds", () => {
    expect(buildFrontierDots(world)).toEqual([{ cellId: 10, x: 15, y: 15 }]);
  });
});

describe("buildRoutePolylines", () => {
  it("maps route points", () => {
    expect(buildRoutePolylines(world)).toEqual([
      {
        id: 7,
        group: "roads",
        points: [
          { x: 0, y: 0 },
          { x: 5, y: 5 },
        ],
      },
    ]);
  });
});
