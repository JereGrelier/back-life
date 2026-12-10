import { createRng, type Person } from "@back-life/shared";
import { createSyntheticWorld, runYears, tick } from "@back-life/sim-core";
import { describe, expect, it } from "vitest";
import { spawnCohort } from "./spawn.js";
import { tickAgents } from "./tick.js";

describe("tickAgents", () => {
  it("ages the cohort and stays deterministic", () => {
    const base = createSyntheticWorld("agents");
    const seeded = spawnCohort(base, createRng("agents-spawn"), { count: 10 });

    const run = (label: string) => {
      const rng = createRng(label);
      let world = base;
      let agents: readonly Person[] = seeded;
      for (let i = 0; i < 5; i += 1) {
        world = tick(world, rng);
        const result = tickAgents(world, agents, rng);
        world = result.world;
        agents = result.agents;
      }
      return { world, agents };
    };

    const a = run("agents");
    const b = run("agents");
    expect(a.agents).toEqual(b.agents);
    expect(a.world.events).toEqual(b.world.events);
    for (const person of a.agents) {
      const orig = seeded.find((s) => s.id === person.id);
      if (orig) expect(person.age).toBe(orig.age + 5);
    }
  });

  it("can kill elders and emit death life events", () => {
    let world = createSyntheticWorld("mortal");
    const rng = createRng("mortal-run");
    let agents = spawnCohort(world, createRng("mortal-spawn"), { count: 8 }).map(
      (p, i) => ({ ...p, age: 78 + i }),
    );

    let sawDeath = false;
    for (let i = 0; i < 25; i += 1) {
      world = tick(world, rng);
      const result = tickAgents(world, agents, rng);
      world = result.world;
      agents = result.agents;
      if (world.events.some((e) => e.kind === "life" && e.payload.flavour === "death")) {
        sawDeath = true;
        break;
      }
    }

    expect(sawDeath).toBe(true);
    expect(agents.every((p) => p.age >= 0)).toBe(true);
  });

  it("can birth replacements under the soft cohort target", () => {
    let world = createSyntheticWorld("natal");
    const rng = createRng("natal-run");
    let agents = spawnCohort(world, createRng("natal-spawn"), { count: 4 }).map((p) => ({
      ...p,
      age: 28,
    }));

    let sawBirth = false;
    for (let i = 0; i < 40; i += 1) {
      world = tick(world, rng);
      const result = tickAgents(world, agents, rng);
      world = result.world;
      agents = result.agents;
      if (world.events.some((e) => e.kind === "life" && e.payload.flavour === "birth")) {
        sawBirth = true;
        break;
      }
    }

    expect(sawBirth).toBe(true);
    expect(agents.some((p) => p.age < 16)).toBe(true);
  });

  it("can emit life events and migrations over a few years", () => {
    let world = createSyntheticWorld("drama");
    // Warm macro so war/famine pressure exists sometimes
    world = runYears(world, 8, "drama-macro");
    const rng = createRng("drama-agents");
    let agents = spawnCohort(world, rng, { count: 12 });

    let sawLife = false;
    let sawMove = false;
    const startBurgs = new Map(agents.map((a) => [a.id, a.burgId]));

    for (let i = 0; i < 15; i += 1) {
      world = tick(world, rng);
      const result = tickAgents(world, agents, rng);
      world = result.world;
      agents = result.agents;
      if (world.events.some((e) => e.kind === "life")) sawLife = true;
      for (const person of agents) {
        if (person.burgId !== startBurgs.get(person.id)) sawMove = true;
      }
    }

    expect(sawLife).toBe(true);
    expect(sawMove || agents.some((a) => a.ties.length > 0)).toBe(true);
  });
});
