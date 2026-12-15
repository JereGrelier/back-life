import { describe, expect, it } from "vitest";
import { checkLore } from "./lore.js";
import type { Person, World } from "./world.js";

const world: World = {
  meta: {
    fmgVersion: "1",
    mapName: "t",
    graphWidth: 10,
    graphHeight: 10,
    populationRate: 1000,
    year: 10,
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
  states: [],
  events: [
    { id: "ok", year: 5, kind: "info", title: "Past", body: "", payload: {} },
  ],
  mapSvg: null,
  routes: [],
  cellRoutes: {},
  cultures: [],
};

function person(partial: Partial<Person> & Pick<Person, "id" | "name">): Person {
  return {
    burgId: 1,
    age: 20,
    cultureId: 0,
    needs: { food: 0.5, safety: 0.5, belonging: 0.5, status: 0.5 },
    agenda: "stay",
    ties: [],
    job: "farmer",
    purse: 0,
    inventory: [],
    ...partial,
  };
}

describe("checkLore", () => {
  it("passes a consistent cohort", () => {
    const agents = [
      person({ id: 1, name: "A" }),
      person({
        id: 2,
        name: "B",
        ties: [{ otherId: 1, kind: "friend", strength: 0.4 }],
      }),
    ];
    expect(checkLore(world, { agents, throwOnIssue: false })).toEqual([]);
  });

  it("flags missing burg", () => {
    const agents = [person({ id: 1, name: "A", burgId: 99 })];
    const issues = checkLore(world, { agents, throwOnIssue: false });
    expect(issues.some((i) => i.code === "missing_burg")).toBe(true);
  });

  it("flags orphan tie", () => {
    const agents = [
      person({
        id: 1,
        name: "A",
        ties: [{ otherId: 99, kind: "friend", strength: 0.2 }],
      }),
    ];
    const issues = checkLore(world, { agents, throwOnIssue: false });
    expect(issues.some((i) => i.code === "orphan_tie")).toBe(true);
  });

  it("flags future events", () => {
    const broken: World = {
      ...world,
      events: [
        ...world.events,
        { id: "future", year: 99, kind: "info", title: "X", body: "", payload: {} },
      ],
    };
    const issues = checkLore(broken, { throwOnIssue: false });
    expect(issues.some((i) => i.code === "future_event")).toBe(true);
  });

  it("flags kin age inversion for newborns", () => {
    const agents = [
      person({ id: 1, name: "Parent", age: 0 }),
      person({
        id: 2,
        name: "Baby",
        age: 0,
        ties: [{ otherId: 1, kind: "kin", strength: 0.7 }],
      }),
    ];
    const issues = checkLore(world, { agents, throwOnIssue: false });
    expect(issues.some((i) => i.code === "kin_age")).toBe(true);
  });
});
