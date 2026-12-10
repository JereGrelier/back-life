import { createRng } from "@back-life/shared";
import { createSyntheticWorld } from "@back-life/sim-core";
import { describe, expect, it } from "vitest";
import { spawnCohort } from "./spawn.js";

describe("spawnCohort", () => {
  it("spawns stable agents on valid burgs", () => {
    const world = createSyntheticWorld("spawn");
    const agents = spawnCohort(world, createRng("spawn"), { count: 12 });
    expect(agents).toHaveLength(12);
    const burgIds = new Set(world.burgs.map((b) => b.id));
    for (const person of agents) {
      expect(burgIds.has(person.burgId)).toBe(true);
      expect(person.name.length).toBeGreaterThan(0);
      expect(person.ties).toEqual([]);
    }
    const ids = new Set(agents.map((a) => a.id));
    expect(ids.size).toBe(12);
  });

  it("is deterministic for the same seed", () => {
    const world = createSyntheticWorld("same");
    const a = spawnCohort(world, createRng("same"), { count: 8 });
    const b = spawnCohort(world, createRng("same"), { count: 8 });
    expect(a).toEqual(b);
  });

  it("diverges names when the spawn seed changes", () => {
    const world = createSyntheticWorld("map");
    const a = spawnCohort(world, createRng("poc-seed|Terra"), { count: 8 });
    const b = spawnCohort(world, createRng("other-seed|Foka"), { count: 8 });
    expect(a.map((p) => p.name)).not.toEqual(b.map((p) => p.name));
  });
});
