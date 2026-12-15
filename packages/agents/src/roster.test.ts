import { createRng } from "@back-life/shared";
import { createSyntheticWorld } from "@back-life/sim-core";
import { describe, expect, it } from "vitest";
import {
  HOT_MAX,
  HOT_TARGET,
  materializeHot,
  prepareHotYear,
  ROSTER_SIZE,
  selectHotIds,
  spawnRoster,
  syncRosterFromHot,
} from "./roster.js";
import { tickAgentsYear } from "./tick.js";

describe("roster LOD", () => {
  it("spawns a deterministic named roster", () => {
    const world = createSyntheticWorld("roster");
    const a = spawnRoster(world, createRng("roster"), { count: 100 });
    const b = spawnRoster(world, createRng("roster"), { count: 100 });
    expect(a).toHaveLength(100);
    expect(a).toEqual(b);
    expect(new Set(a.map((c) => c.id)).size).toBe(100);
    for (const row of a) {
      expect(row.name.length).toBeGreaterThan(0);
      expect(row.job).toBeTruthy();
      expect(world.burgs.some((burg) => burg.id === row.burgId)).toBe(true);
    }
  });

  it("selectHot stays within HOT_MAX and includes follow", () => {
    const world = createSyntheticWorld("hot");
    const roster = spawnRoster(world, createRng("hot-roster"), { count: 200 });
    const followId = roster[50]!.id;
    const ids = selectHotIds({
      roster,
      world,
      previousHot: [],
      followPersonId: followId,
      rng: createRng("hot-pick"),
      target: HOT_TARGET,
      max: HOT_MAX,
    });
    expect(ids.length).toBeLessThanOrEqual(HOT_MAX);
    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toContain(followId);
    const followBurg = roster.find((c) => c.id === followId)!.burgId;
    const coBurg = ids.filter(
      (id) => roster.find((c) => c.id === id)?.burgId === followBurg,
    );
    expect(coBurg.length).toBeGreaterThan(1);
  });

  it("selectHot pins every multi-follow id", () => {
    const world = createSyntheticWorld("hot-multi");
    const roster = spawnRoster(world, createRng("hot-multi-roster"), {
      count: 200,
    });
    const a = roster[10]!.id;
    const b = roster[80]!.id;
    const ids = selectHotIds({
      roster,
      world,
      previousHot: [],
      followPersonIds: [a, b],
      rng: createRng("hot-multi-pick"),
      target: HOT_TARGET,
      max: HOT_MAX,
    });
    expect(ids).toContain(a);
    expect(ids).toContain(b);
  });

  it("prepareHot + tick keeps hot bounded over 20 years", () => {
    let world = createSyntheticWorld("lod-run");
    const rng = createRng("lod-run");
    let roster = spawnRoster(world, createRng("lod-roster"), { count: ROSTER_SIZE });
    expect(roster).toHaveLength(ROSTER_SIZE);

    let hot = materializeHot(
      roster,
      selectHotIds({
        roster,
        world,
        previousHot: [],
        followPersonId: null,
        rng: createRng("lod-hot0"),
      }),
      [],
      world,
      createRng("lod-mat0"),
    );

    for (let i = 0; i < 20; i += 1) {
      world = { ...world, meta: { ...world.meta, year: world.meta.year + 1 } };
      const prepared = prepareHotYear({
        roster,
        world,
        previousHot: hot,
        followPersonId: hot[0]?.id ?? null,
        rng: createRng(`lod-prep-${i}`),
      });
      expect(prepared.hot.length).toBeLessThanOrEqual(HOT_MAX);
      const result = tickAgentsYear(world, prepared.hot, rng, { roster });
      world = result.world;
      hot = result.agents;
      expect(hot.length).toBeLessThanOrEqual(HOT_MAX);
      roster = syncRosterFromHot(roster, hot, world.meta.year);
      expect(roster.length).toBeLessThanOrEqual(ROSTER_SIZE);
      expect(roster.length).toBeGreaterThanOrEqual(ROSTER_SIZE - 5);
    }
  });
});
