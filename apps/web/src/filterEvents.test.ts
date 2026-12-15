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

  it("scopes inspect burg with resident life like follow (B3)", () => {
    const withLife: SimEvent[] = [
      ...events,
      {
        id: "5",
        year: 5,
        kind: "life",
        title: "Work",
        body: "",
        payload: { personId: 9, burgId: 1, flavour: "work" },
      },
    ];
    const agents = [
      {
        id: 9,
        name: "N",
        burgId: 1,
        age: 20,
        cultureId: 0,
        needs: { food: 0.5, safety: 0.5, belonging: 0.5, status: 0.5 },
        agenda: "stay" as const,
        ties: [],
        job: "farmer" as const,
        purse: 0,
        inventory: [],
      },
    ];
    const scoped = filterEvents(withLife, {
      selection: { kind: "burg", id: 1 },
      world,
      agents,
    });
    expect(scoped.map((e) => e.id)).toContain("5");
    expect(scoped.map((e) => e.id)).toContain("2");
  });

  it("unions multi-follow person life events", () => {
    const withLife: SimEvent[] = [
      {
        id: "l1",
        year: 1,
        kind: "life",
        title: "A",
        body: "",
        payload: { personId: 1, flavour: "work" },
      },
      {
        id: "l2",
        year: 2,
        kind: "life",
        title: "B",
        body: "",
        payload: { personId: 2, flavour: "work" },
      },
      {
        id: "l3",
        year: 3,
        kind: "life",
        title: "C",
        body: "",
        payload: { personId: 3, flavour: "work" },
      },
    ];
    const scoped = filterEvents(withLife, {
      follow: { personIds: [1, 2], burgId: null },
      world,
      agents: [],
    });
    expect(scoped.map((e) => e.id).sort()).toEqual(["l1", "l2"]);
  });
});
