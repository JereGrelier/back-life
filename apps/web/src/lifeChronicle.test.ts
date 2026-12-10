import type { Person, World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import { buildLifeChronicle } from "./lifeChronicle";

const world: World = {
  meta: {
    fmgVersion: "1",
    mapName: "t",
    graphWidth: 100,
    graphHeight: 80,
    populationRate: 1000,
    year: 5,
    seed: "t",
    mapSeed: "t",
  },
  cells: [
    {
      id: 1,
      biome: 4,
      biomeColor: "#ccc",
      stateId: 1,
      burgId: 1,
      cultureId: 0,
      pop: 1,
      habitability: 50,
      x: 10,
      y: 10,
    },
    {
      id: 2,
      biome: 4,
      biomeColor: "#ccc",
      stateId: 1,
      burgId: 2,
      cultureId: 0,
      pop: 1,
      habitability: 50,
      x: 90,
      y: 10,
    },
  ],
  burgs: [
    {
      id: 1,
      name: "Alpha",
      cellId: 1,
      stateId: 1,
      x: 10,
      y: 10,
      population: 2,
      capital: true,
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
      name: "Beta",
      cellId: 2,
      stateId: 1,
      x: 90,
      y: 10,
      population: 2,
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
  states: [{ id: 1, name: "A", color: "#a00", capitalBurgId: 1, wealth: 1, expansionism: 1 }],
  cultures: [{ id: 3, name: "Nordics", color: "#445566" }],
  events: [
    {
      id: "3-life-1",
      year: 3,
      kind: "life",
      title: "Asha leaves Alpha",
      body: "On the road.",
      payload: {
        personId: 1,
        fromBurgId: 1,
        burgId: 2,
        flavour: "migrate",
      },
    },
  ],
  mapSvg: null,
  routes: [],
  cellRoutes: {},
};

const person: Person = {
  id: 1,
  name: "Asha Ash",
  burgId: 2,
  age: 20,
  cultureId: 3,
  needs: { food: 0.5, safety: 0.5, belonging: 0.5, status: 0.5 },
  agenda: "stay",
  ties: [{ otherId: 2, kind: "friend", strength: 0.4 }],
  job: "farmer",
  purse: 5,
  inventory: [],
};

const friend: Person = {
  ...person,
  id: 2,
  name: "Bram Oak",
  ties: [{ otherId: 1, kind: "friend", strength: 0.4 }],
};

describe("buildLifeChronicle", () => {
  it("builds stops and a straight fallback path", () => {
    const life = buildLifeChronicle(world, person, [person, friend]);
    expect(life.stops.map((s) => s.burgName)).toEqual(["Alpha", "Beta"]);
    expect(life.path[0]).toMatchObject({ x: 10, y: 10 });
    expect(life.path[life.path.length - 1]).toMatchObject({ x: 90, y: 10 });
    expect(life.events).toHaveLength(1);
    expect(life.usedRoutes).toBe(false);
    expect(life.cultureName).toBe("Nordics");
    expect(life.ties).toEqual([
      { otherId: 2, name: "Bram Oak", kind: "friend", strength: "0.40" },
    ]);
  });
});
