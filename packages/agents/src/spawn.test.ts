import { createRng } from "@back-life/shared";
import { createSyntheticWorld } from "@back-life/sim-core";
import { describe, expect, it } from "vitest";
import { nextPersonId, spawnCohort } from "./spawn.js";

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
      expect(person.job).toBeTruthy();
      expect(person.purse).toBeGreaterThanOrEqual(0);
      expect(person.inventory).toEqual([]);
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

  it("does not reuse person ids present in the life journal", () => {
    const world = createSyntheticWorld("ids");
    const agents = spawnCohort(world, createRng("ids"), { count: 3 });
    const deadId = Math.max(...agents.map((a) => a.id));
    const survivors = agents.filter((a) => a.id !== deadId);
    const withJournal = {
      ...world,
      events: [
        {
          id: "1-life-1",
          year: 1,
          kind: "life" as const,
          title: "gone",
          body: "",
          payload: { personId: deadId, flavour: "death" },
        },
      ],
    };
    expect(nextPersonId(survivors, withJournal)).toBe(deadId + 1);
  });

  it("does not reuse ids present on the cold roster", () => {
    const world = createSyntheticWorld("roster-ids");
    const agents = spawnCohort(world, createRng("roster-ids"), { count: 4 });
    const roster = Array.from({ length: 1000 }, (_, i) => ({ id: i + 1 }));
    expect(nextPersonId(agents, world, roster)).toBe(1001);
  });
});
