import type { Person, World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import { buildBurgChronicle, collectBurgScopedEvents } from "./burgChronicle";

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
  cultures: [],
  events: [
    {
      id: "2-war-1",
      year: 2,
      kind: "war",
      title: "War",
      body: "Fighting.",
      payload: { stateId: 1, attacker: 2, defender: 1 },
    },
    {
      id: "3-s0-life-1",
      year: 3,
      season: 0,
      kind: "life",
      title: "Asha arrives",
      body: "On the road.",
      payload: {
        personId: 1,
        fromBurgId: 2,
        burgId: 1,
        flavour: "migrate",
      },
    },
    {
      id: "4-s1-life-1",
      year: 4,
      season: 1,
      kind: "life",
      title: "Bram leaves",
      body: "Departed.",
      payload: {
        personId: 2,
        fromBurgId: 1,
        burgId: 2,
        flavour: "flee",
      },
    },
    {
      id: "4-s2-life-2",
      year: 4,
      season: 2,
      kind: "life",
      title: "Elsewhere",
      body: "Not here.",
      payload: {
        personId: 99,
        fromBurgId: 2,
        burgId: 2,
        flavour: "migrate",
      },
    },
  ],
  mapSvg: null,
  routes: [],
  cellRoutes: {},
};

const resident: Person = {
  id: 1,
  name: "Asha Ash",
  burgId: 1,
  age: 20,
  cultureId: 0,
  needs: { food: 0.5, safety: 0.5, belonging: 0.5, status: 0.5 },
  agenda: "stay",
  ties: [],
  job: "farmer",
  purse: 5,
  inventory: [],
};

describe("collectBurgScopedEvents", () => {
  it("includes state wars and burg migrations, merges resident life", () => {
    const scoped = collectBurgScopedEvents(world.events, world.burgs[0]!, [resident]);
    const ids = scoped.map((e) => e.id);
    expect(ids).toContain("2-war-1");
    expect(ids).toContain("3-s0-life-1");
    expect(ids).toContain("4-s1-life-1");
    expect(ids).not.toContain("4-s2-life-2");
    expect(ids).toEqual([...ids].sort((a, b) => {
      const ea = world.events.find((e) => e.id === a)!;
      const eb = world.events.find((e) => e.id === b)!;
      return ea.year - eb.year || (ea.season ?? 3) - (eb.season ?? 3) || a.localeCompare(b);
    }));
  });
});

describe("buildBurgChronicle", () => {
  it("builds arrival/departure beats and counts", () => {
    const chronicle = buildBurgChronicle(world, 1, [resident]);
    expect(chronicle).not.toBeNull();
    expect(chronicle!.burg.name).toBe("Alpha");
    expect(chronicle!.beats.map((b) => b.kind)).toEqual(["arrival", "departure"]);
    expect(chronicle!.beats[0]!.label).toContain("Beta");
    expect(chronicle!.beats[1]!.label).toContain("Beta");
    expect(chronicle!.stats.arrivalCount).toBe(1);
    expect(chronicle!.stats.departureCount).toBe(1);
    expect(chronicle!.stats.macroCount).toBeGreaterThanOrEqual(1);
    expect(chronicle!.events.some((e) => e.kind === "war")).toBe(true);
  });

  it("returns null for unknown burg", () => {
    expect(buildBurgChronicle(world, 99)).toBeNull();
  });
});
