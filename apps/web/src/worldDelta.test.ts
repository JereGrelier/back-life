import type { SimEvent, World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import {
  buildHeatLayer,
  buildWorldDelta,
  burgOverlayRadius,
  cellOverlayRadius,
  emptyWorldDeltaState,
  percentileSorted,
} from "./worldDelta";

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
      id: 1,
      biome: 4,
      biomeColor: "#c8d68f",
      stateId: 1,
      burgId: 0,
      cultureId: 0,
      pop: 1,
      habitability: 50,
      x: 10,
      y: 10,
    },
    {
      id: 2,
      biome: 4,
      biomeColor: "#c8d68f",
      stateId: 2,
      burgId: 0,
      cultureId: 0,
      pop: 1,
      habitability: 50,
      x: 40,
      y: 40,
    },
    {
      id: 3,
      biome: 0,
      biomeColor: "#466eab",
      stateId: 0,
      burgId: 0,
      cultureId: 0,
      pop: 0,
      habitability: 0,
      x: 90,
      y: 90,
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
  states: [
    {
      id: 1,
      name: "A",
      color: "#f00",
      capitalBurgId: 1,
      wealth: 10,
      expansionism: 1,
    },
    {
      id: 2,
      name: "B",
      color: "#00f",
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

describe("overlay radius helpers", () => {
  it("computes cell radius from graph density", () => {
    expect(cellOverlayRadius(100, 100, 4)).toBeGreaterThan(6);
  });

  it("sizes capital burgs fixed and others by pop", () => {
    expect(burgOverlayRadius(9, true)).toBe(7);
    expect(burgOverlayRadius(9, false)).toBe(4 + 3);
  });
});

describe("buildHeatLayer", () => {
  it("uses burg coords only and normalizes on p95", () => {
    const dense: World = {
      ...world,
      burgs: [
        { ...world.burgs[0]!, population: 1, x: 10, y: 10 },
        { ...world.burgs[1]!, population: 100, x: 40, y: 40 },
      ],
      // Fake rural pop on ocean lattice cell must not appear in heat.
      cells: world.cells.map((c) =>
        c.id === 3 ? { ...c, pop: 999, habitability: 0 } : c,
      ),
    };
    const heat = buildHeatLayer(dense);
    expect(heat).toHaveLength(2);
    expect(heat.find((h) => h.id === 3)).toBeUndefined();
    expect(heat.find((h) => h.id === 1)?.t).toBeCloseTo(1 / 100);
    expect(heat.find((h) => h.id === 2)?.t).toBe(1);
    expect(heat.find((h) => h.id === 2)).toMatchObject({ x: 40, y: 40 });
  });

  it("returns empty heat when includeHeat is false", () => {
    const { message } = buildWorldDelta(world, emptyWorldDeltaState(), {
      includeHeat: false,
    });
    expect(message.heat).toEqual([]);
  });

  it("includes heat when includeHeat is true", () => {
    const { message } = buildWorldDelta(world, emptyWorldDeltaState(), {
      includeHeat: true,
    });
    expect(message.heat.length).toBe(2);
    expect(message.heat.every((h) => h.t > 0 && h.t <= 1)).toBe(true);
  });

  it("computes percentileSorted", () => {
    expect(percentileSorted([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95)).toBe(10);
    expect(percentileSorted([], 95)).toBe(0);
  });
});

describe("buildWorldDelta", () => {
  it("sends full ownership on first paint (full mode)", () => {
    const { message, next } = buildWorldDelta(world, emptyWorldDeltaState());
    expect(message.ownershipFull).toBe(true);
    expect(message.ownership).toHaveLength(2);
    expect(message.burgs).toHaveLength(2);
    expect(message.burgs[0]?.r).toBe(7);
    expect(next.ownershipByCell.get(1)).toBe(1);
  });

  it("skips lattice paint on first paint in changes mode", () => {
    const { message, next } = buildWorldDelta(world, emptyWorldDeltaState(), {
      ownershipMode: "changes",
    });
    expect(message.ownershipFull).toBe(true);
    expect(message.ownership).toEqual([]);
    expect(next.ownershipByCell.get(1)).toBe(1);
  });

  it("sends no ownership or burgs in FMG-native mode", () => {
    const { message } = buildWorldDelta(world, emptyWorldDeltaState(), {
      ownershipMode: "none",
      includeBurgs: false,
    });
    expect(message.ownership).toEqual([]);
    expect(message.burgs).toEqual([]);
    expect(message.burgVisuals).toEqual([]);
  });

  it("includes burg visuals when requested", () => {
    const { message } = buildWorldDelta(world, emptyWorldDeltaState(), {
      ownershipMode: "none",
      includeBurgs: false,
      includeBurgVisuals: true,
    });
    expect(message.burgVisuals).toHaveLength(2);
    expect(message.burgVisuals.every((i) => i.s >= 0.75 && i.s <= 2.25)).toBe(true);
    expect(message.burgVisuals.some((i) => i.tier === "palace")).toBe(true);
  });

  it("keeps drifted cells vs baseline across ticks", () => {
    const first = buildWorldDelta(world, emptyWorldDeltaState(), {
      ownershipMode: "drift",
      includeBurgs: false,
    });
    expect(first.message.ownership).toEqual([]);
    expect(first.next.baselineByCell.get(2)).toBe(2);

    const conquered: World = {
      ...world,
      meta: { ...world.meta, year: 2 },
      cells: world.cells.map((c) =>
        c.id === 2 ? { ...c, stateId: 1 } : c,
      ),
      events: [],
    };
    const mid = buildWorldDelta(conquered, first.next, {
      ownershipMode: "drift",
      includeBurgs: false,
    });
    expect(mid.message.ownership).toEqual([
      { id: 2, x: 40, y: 40, stateId: 1, color: "#f00" },
    ]);

    const quiet: World = {
      ...conquered,
      meta: { ...conquered.meta, year: 3 },
      events: [],
    };
    const later = buildWorldDelta(quiet, mid.next, {
      ownershipMode: "drift",
      includeBurgs: false,
    });
    expect(later.message.ownership).toEqual([
      { id: 2, x: 40, y: 40, stateId: 1, color: "#f00" },
    ]);
  });

  it("diffs only changed ownership cells", () => {
    const first = buildWorldDelta(world, emptyWorldDeltaState(), {
      ownershipMode: "changes",
    });
    const conquered: World = {
      ...world,
      meta: { ...world.meta, year: 2 },
      cells: world.cells.map((c) =>
        c.id === 2 ? { ...c, stateId: 1 } : c,
      ),
      events: [
        {
          id: "2-1",
          year: 2,
          kind: "border_shift",
          title: "Border", body: "",
          payload: { cellId: 2, from: 2, to: 1 },
        } satisfies SimEvent,
      ],
    };
    const { message } = buildWorldDelta(conquered, first.next, {
      ownershipMode: "changes",
    });
    expect(message.ownershipFull).toBe(true);
    expect(message.ownership).toEqual([
      {
        id: 2,
        x: 40,
        y: 40,
        stateId: 1,
        color: "#f00",
      },
    ]);
    expect(message.flashes).toEqual([
      { eventId: "2-1", x: 40, y: 40, kind: "border_shift" },
    ]);
  });

  it("emits boom flash at state capital", () => {
    const first = buildWorldDelta(world, emptyWorldDeltaState(), {
      ownershipMode: "changes",
    });
    const nextWorld: World = {
      ...world,
      meta: { ...world.meta, year: 2 },
      events: [
        {
          id: "2-1",
          year: 2,
          kind: "boom",
          title: "Boom", body: "",
          payload: { stateId: 1 },
        },
      ],
    };
    const { message } = buildWorldDelta(nextWorld, first.next, {
      ownershipMode: "changes",
    });
    expect(message.flashes).toEqual([
      { eventId: "2-1", x: 10, y: 10, kind: "boom" },
    ]);
  });

  it("emits famine and life flashes", () => {
    const first = buildWorldDelta(world, emptyWorldDeltaState(), {
      ownershipMode: "changes",
    });
    const nextWorld: World = {
      ...world,
      meta: { ...world.meta, year: 2 },
      events: [
        {
          id: "2-1",
          year: 2,
          kind: "famine",
          title: "Famine",
          body: "",
          payload: { stateId: 1 },
        },
        {
          id: "2-2",
          year: 2,
          kind: "life",
          title: "Meet",
          body: "",
          payload: { burgId: 2 },
        },
      ],
    };
    const { message } = buildWorldDelta(nextWorld, first.next, {
      ownershipMode: "none",
    });
    expect(message.flashes).toEqual([
      { eventId: "2-1", x: 10, y: 10, kind: "famine" },
      { eventId: "2-2", x: 40, y: 40, kind: "life" },
    ]);
  });
});
