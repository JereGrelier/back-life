import type { SimEvent, World } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import {
  buildWorldDelta,
  burgOverlayRadius,
  cellOverlayRadius,
  emptyWorldDeltaState,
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
  mapSvg: null,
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
          title: "Border",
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
      { x: 40, y: 40, kind: "border_shift" },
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
          title: "Boom",
          payload: { stateId: 1 },
        },
      ],
    };
    const { message } = buildWorldDelta(nextWorld, first.next, {
      ownershipMode: "changes",
    });
    expect(message.flashes).toEqual([{ x: 10, y: 10, kind: "boom" }]);
  });
});
