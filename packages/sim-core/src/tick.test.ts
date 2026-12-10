import { createRng } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import { createSyntheticWorld } from "./syntheticWorld.js";
import { runYears, tick } from "./tick.js";

describe("tick", () => {
  it("advances year by 1", () => {
    const world = createSyntheticWorld();
    const next = tick(world, createRng("a"));
    expect(next.meta.year).toBe(1);
    expect(world.meta.year).toBe(0);
  });

  it("is deterministic for the same seed sequence", () => {
    const base = createSyntheticWorld("same");
    const a = runYears(base, 20, "same");
    const b = runYears(base, 20, "same");
    expect(a.meta.year).toBe(20);
    expect(a.events).toEqual(b.events);
    expect(a.cells).toEqual(b.cells);
    expect(a.states).toEqual(b.states);
  });

  it("diverges with different seeds", () => {
    const base = createSyntheticWorld();
    const a = runYears(base, 30, "seed-a");
    const b = runYears(base, 30, "seed-b");
    expect(a.events).not.toEqual(b.events);
  });

  it("runs 50 years without NaN", () => {
    const result = runYears(createSyntheticWorld(), 50, "fifty");
    expect(result.meta.year).toBe(50);
    for (const cell of result.cells) {
      expect(Number.isFinite(cell.pop)).toBe(true);
      expect(cell.pop).toBeGreaterThanOrEqual(0);
    }
    for (const burg of result.burgs) {
      expect(Number.isFinite(burg.population)).toBe(true);
      expect(Number.isFinite(burg.wealth)).toBe(true);
    }
    for (const state of result.states) {
      expect(Number.isFinite(state.wealth)).toBe(true);
    }
    expect(result.events.length).toBeGreaterThan(0);
  });

  it("does not emit boom every year", () => {
    const result = runYears(createSyntheticWorld("variety"), 40, "variety");
    const boomYears = new Set(
      result.events.filter((e) => e.kind === "boom").map((e) => e.year),
    );
    expect(boomYears.size).toBeLessThan(25);
    const kinds = new Set(result.events.map((e) => e.kind));
    expect(kinds.size).toBeGreaterThan(1);
  });

  it("can emit famine when population collapses", () => {
    const world = createSyntheticWorld("famine");
    const starved = {
      ...world,
      cells: world.cells.map((c) => ({
        ...c,
        habitability: 0,
        pop: c.pop > 0 ? 80 : 0,
      })),
      burgs: world.burgs.map((b) => ({ ...b, population: 60 })),
    };
    let current = starved;
    let sawFamine = false;
    const rng = createRng("famine-run");
    for (let i = 0; i < 40; i += 1) {
      current = tick(current, rng);
      if (current.events.some((e) => e.kind === "famine")) {
        sawFamine = true;
        break;
      }
    }
    expect(sawFamine).toBe(true);
  });

  it("can emit plague over many years", () => {
    const result = runYears(createSyntheticWorld("plague"), 200, "plague-hunt");
    expect(result.events.some((e) => e.kind === "plague")).toBe(true);
  });

  it("attaches procedural bodies to events", () => {
    const result = runYears(createSyntheticWorld("bodies"), 40, "bodies");
    expect(result.events.length).toBeGreaterThan(0);
    for (const event of result.events) {
      expect(event.body.trim().length).toBeGreaterThan(20);
      expect(event.title.trim().length).toBeGreaterThan(0);
    }
  });
});
