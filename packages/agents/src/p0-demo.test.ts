import { assertLore, createRng } from "@back-life/shared";
import { createSyntheticWorld, tick } from "@back-life/sim-core";
import { describe, expect, it } from "vitest";
import {
  HOT_MAX,
  prepareHotYear,
  ROSTER_SIZE,
  spawnRoster,
  syncRosterFromHot,
} from "./roster.js";
import { tickAgentsYear } from "./tick.js";

/**
 * Competitive P0 demo: pin 8 lives, run 50 years, lore stays consistent.
 */
describe("P0 demo 8 lives / 50 years", () => {
  it("keeps 8 followed ids hot and lore-clean for 50 years", () => {
    let world = createSyntheticWorld("p0-demo");
    const rng = createRng("p0-demo-sim");
    let roster = spawnRoster(world, createRng("p0-demo-roster"), {
      count: ROSTER_SIZE,
    });
    const followPersonIds = roster.slice(0, 8).map((c) => c.id);
    expect(followPersonIds).toHaveLength(8);

    let prepared = prepareHotYear({
      roster,
      world,
      previousHot: [],
      followPersonIds,
      rng: createRng("p0-demo-hot0"),
    });
    let hot = prepared.hot;

    for (let i = 0; i < 50; i += 1) {
      world = tick(world, rng);
      prepared = prepareHotYear({
        roster,
        world,
        previousHot: hot,
        followPersonIds,
        rng: createRng(`p0-demo-prep-${i}`),
      });
      for (const id of followPersonIds) {
        expect(prepared.hotIds).toContain(id);
      }
      expect(prepared.hot.length).toBeLessThanOrEqual(HOT_MAX);
      const result = tickAgentsYear(world, prepared.hot, rng, { roster });
      world = result.world;
      hot = result.agents;
      roster = syncRosterFromHot(roster, hot, world.meta.year);
      assertLore(world, hot, roster);
    }

    expect(world.meta.year).toBeGreaterThanOrEqual(50);
    const lifeEvents = world.events.filter((e) => e.kind === "life");
    expect(lifeEvents.length).toBeGreaterThan(0);
  });
});
