import { createSyntheticWorld } from "@back-life/sim-core";
import { describe, expect, it } from "vitest";
import { createSnapshotRing } from "./yearSnapshots";

describe("yearSnapshots", () => {
  it("stores and restores a year with mapSvg reattached + rng", () => {
    const ring = createSnapshotRing(5);
    const world = {
      ...createSyntheticWorld("snap"),
      mapSvg: "<svg id='big'/>",
      meta: { ...createSyntheticWorld("snap").meta, year: 3 },
    };
    ring.push(world, [], 42);
    const restored = ring.restore(3, "<svg id='fallback'/>");
    expect(restored).not.toBeNull();
    expect(restored!.world.meta.year).toBe(3);
    expect(restored!.world.mapSvg).toBe("<svg id='fallback'/>");
    expect(restored!.rngState).toBe(42);
  });

  it("evicts oldest when over capacity", () => {
    const ring = createSnapshotRing(3);
    const base = createSyntheticWorld("cap");
    for (let y = 0; y < 5; y += 1) {
      ring.push({ ...base, meta: { ...base.meta, year: y } }, [], y);
    }
    expect(ring.minYear()).toBe(2);
    expect(ring.maxYear()).toBe(4);
    expect(ring.get(0)).toBeNull();
    expect(ring.get(4)).not.toBeNull();
  });

  it("truncateAfter drops future branch", () => {
    const ring = createSnapshotRing(10);
    const base = createSyntheticWorld("cut");
    for (let y = 0; y < 5; y += 1) {
      ring.push({ ...base, meta: { ...base.meta, year: y } }, [], y);
    }
    ring.truncateAfter(2);
    expect(ring.maxYear()).toBe(2);
    expect(ring.get(3)).toBeNull();
  });

  it("hydrate restores list and respects capacity", () => {
    const ring = createSnapshotRing(3);
    const base = createSyntheticWorld("hyd");
    ring.hydrate(
      [0, 1, 2, 3].map((year) => ({
        year,
        world: { ...base, mapSvg: null, meta: { ...base.meta, year } },
        agents: [],
        roster: [],
        rngState: year,
      })),
    );
    expect(ring.minYear()).toBe(1);
    expect(ring.maxYear()).toBe(3);
    expect(ring.get(3)?.rngState).toBe(3);
  });
});
