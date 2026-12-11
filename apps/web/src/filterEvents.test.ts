import type { SimEvent, World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import { filterEvents, kindFilterLabel } from "./filterEvents";

const events: SimEvent[] = [
  { id: "1", year: 1, kind: "war", title: "War A", body: "", payload: { attacker: 1, defender: 2 } },
  { id: "2", year: 2, kind: "boom", title: "Boom 1", body: "", payload: { stateId: 1 } },
  { id: "3", year: 3, kind: "info", title: "Info 2", body: "", payload: { stateId: 2 } },
  { id: "4", year: 4, kind: "war", title: "War B", body: "", payload: { attacker: 2, defender: 1 } },
];

const world: World = {
  meta: {
    fmgVersion: "1",
    mapName: "t",
    graphWidth: 10,
    graphHeight: 10,
    populationRate: 1000,
    year: 4,
    seed: "t",
    mapSeed: "t",
  },
  cells: [],
  burgs: [
    {
      id: 1,
      name: "Cap",
      cellId: 1,
      stateId: 1,
      x: 1,
      y: 1,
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
  ],
  states: [
    { id: 1, name: "A", color: "#a00", capitalBurgId: 1, wealth: 10, expansionism: 1 },
    { id: 2, name: "B", color: "#0a0", capitalBurgId: 0, wealth: 5, expansionism: 1 },
  ],
  events,
  mapSvg: null,
    routes: [],
    cellRoutes: {},
  cultures: [],
};

describe("filterEvents", () => {
  it("returns all when kind is all", () => {
    expect(filterEvents(events).map((e) => e.id)).toEqual(["1", "2", "3", "4"]);
  });

  it("filters by kind", () => {
    expect(filterEvents(events, { kind: "war" }).map((e) => e.id)).toEqual(["1", "4"]);
  });

  it("scopes to inspected state", () => {
    const scoped = filterEvents(events, {
      selection: { kind: "state", id: 1 },
      world,
    });
    expect(scoped.map((e) => e.id).sort()).toEqual(["1", "2", "4"]);
  });

  it("combines kind + inspect", () => {
    const scoped = filterEvents(events, {
      kind: "war",
      selection: { kind: "state", id: 1 },
      world,
    });
    expect(scoped.map((e) => e.id).sort()).toEqual(["1", "4"]);
  });

  it("exposes readable French labels", () => {
    expect(kindFilterLabel("all")).toBe("Tous");
    expect(kindFilterLabel("border_shift")).toBe("Frontières");
    expect(kindFilterLabel("plague")).toBe("Peste");
  });
});
