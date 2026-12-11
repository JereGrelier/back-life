import type { Person, SimEvent, World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import {
  buildBurgInspect,
  buildInspect,
  buildStateInspect,
  eventsRelatedToBurg,
  findNearestBurg,
  formatPopulation,
} from "./inspect";

const world: World = {
  meta: {
    fmgVersion: "1",
    mapName: "t",
    graphWidth: 100,
    graphHeight: 80,
    populationRate: 1000,
    year: 3,
    seed: "t",
    mapSeed: "t",
  },
  cells: [
    {
      id: 1,
      biome: 4,
      biomeColor: "#ccc",
      stateId: 1,
      burgId: 0,
      cultureId: 0,
      pop: 3,
      habitability: 50,
      x: 10,
      y: 10,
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
      population: 19.5,
      capital: true,
      wealth: 40,
        port: false,
        walls: false,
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
      x: 80,
      y: 80,
      population: 2,
      capital: false,
      wealth: 8,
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
      name: "Aurora",
      color: "#a00",
      capitalBurgId: 1,
      wealth: 100,
      expansionism: 1.2,
    },
    {
      id: 2,
      name: "Borea",
      color: "#0a0",
      capitalBurgId: 2,
      wealth: 50,
      expansionism: 1,
    },
  ],
  events: [
    {
      id: "e1",
      year: 1,
      kind: "boom",
      title: "Aurora boom", body: "",
      payload: { stateId: 1 },
    },
    {
      id: "e2",
      year: 2,
      kind: "war",
      title: "Raid", body: "",
      payload: { attacker: 2, defender: 1 },
    },
    {
      id: "e3",
      year: 3,
      kind: "info",
      title: "Elsewhere", body: "",
      payload: { stateId: 2 },
    },
  ] satisfies SimEvent[],
  cultures: [],
  mapSvg: null,
    routes: [],
    cellRoutes: {},
};

describe("formatPopulation", () => {
  it("scales FMG units by populationRate", () => {
    expect(formatPopulation(19.5, 1000).replace(/\s/g, "")).toBe("19500");
  });
});

describe("findNearestBurg", () => {
  it("returns the closest burg within maxDist", () => {
    expect(findNearestBurg(world, 12, 11, 10)?.id).toBe(1);
    expect(findNearestBurg(world, 12, 11, 1)).toBeNull();
  });
});

describe("eventsRelatedToBurg", () => {
  it("keeps events for the burg's state, newest first", () => {
    const related = eventsRelatedToBurg(world.events, world.burgs[0]!);
    expect(related.map((e) => e.id)).toEqual(["e2", "e1"]);
  });
});

const agents: readonly Person[] = [
  {
    id: 10,
    name: "Ada",
    burgId: 1,
    age: 32,
    cultureId: 0,
    needs: { food: 0.8, safety: 0.7, belonging: 0.5, status: 0.4 },
    agenda: "work",
    ties: [],
    job: "smith",
    purse: 12,
    inventory: [{ id: "i1", label: "Hammer", kind: "smith" }],
  },
  {
    id: 11,
    name: "Bo",
    burgId: 2,
    age: 20,
    cultureId: 0,
    needs: { food: 0.5, safety: 0.5, belonging: 0.5, status: 0.5 },
    agenda: "stay",
    ties: [],
    job: "farmer",
    purse: 3,
    inventory: [],
  },
  {
    id: 12,
    name: "Cid",
    burgId: 1,
    age: 41,
    cultureId: 0,
    needs: { food: 0.3, safety: 0.2, belonging: 0.6, status: 0.1 },
    agenda: "flee",
    ties: [],
    job: "soldier",
    purse: 8,
    inventory: [],
  },
];

describe("buildBurgInspect", () => {
  it("assembles burg panel fields", () => {
    const data = buildBurgInspect(world, 1);
    expect(data?.kind).toBe("burg");
    expect(data?.burg.name).toBe("Cap");
    expect(data?.state?.name).toBe("Aurora");
    expect(data?.cultureName).toBeNull();
    expect(data?.populationDisplay.replace(/\s/g, "")).toBe("19500");
    expect(data?.events).toHaveLength(2);
    expect(data?.habitabilityDisplay).toBe("50");
    expect(data?.residents).toEqual([]);
    expect(data?.mapSeed).toBe("t");
    expect(data?.populationRate).toBe(1000);
  });

  it("lists cohort residents at the burg with agenda labels", () => {
    const data = buildBurgInspect(world, 1, agents);
    expect(data?.residents.map((r) => r.id)).toEqual([10, 12]);
    expect(data?.residents).toEqual([
      { id: 10, name: "Ada", age: 32, agendaLabel: "Travailler" },
      { id: 12, name: "Cid", age: 41, agendaLabel: "Fuir" },
    ]);
  });
});

describe("buildInspect burg", () => {
  it("passes agents into burg inspect", () => {
    const data = buildInspect(world, { kind: "burg", id: 1 }, agents);
    expect(data?.kind).toBe("burg");
    if (data?.kind !== "burg") return;
    expect(data.residents).toHaveLength(2);
  });
});

describe("buildStateInspect", () => {
  it("aggregates urban/rural pop and state events", () => {
    const data = buildStateInspect(world, 1);
    expect(data?.kind).toBe("state");
    expect(data?.state.name).toBe("Aurora");
    expect(data?.burgCount).toBe(1);
    expect(data?.capitalName).toBe("Cap");
    expect(data?.urbanPopulationDisplay.replace(/\s/g, "")).toBe("19500");
    expect(data?.ruralPopulationDisplay.replace(/\s/g, "")).toBe("3000");
    expect(data?.events.map((e) => e.id)).toEqual(["e2", "e1"]);
  });
});
