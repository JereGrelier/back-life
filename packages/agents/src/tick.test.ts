import { createRng, SEASONS_PER_YEAR, type Person } from "@back-life/shared";
import { createSyntheticWorld, runYears, tick } from "@back-life/sim-core";
import { describe, expect, it } from "vitest";
import { spawnCohort } from "./spawn.js";
import {
  createAgentSeasonScratch,
  tickAgents,
  tickAgentsYear,
  workPurseDelta,
} from "./tick.js";

describe("tickAgentsYear", () => {
  it("ages the cohort and stays deterministic", () => {
    const base = createSyntheticWorld("agents");
    const seeded = spawnCohort(base, createRng("agents-spawn"), { count: 10 });

    const run = (label: string) => {
      const rng = createRng(label);
      let world = base;
      let agents: readonly Person[] = seeded;
      for (let i = 0; i < 5; i += 1) {
        world = tick(world, rng);
        const result = tickAgentsYear(world, agents, rng);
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
      const result = tickAgentsYear(world, agents, rng);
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
      const result = tickAgentsYear(world, agents, rng);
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
      const result = tickAgentsYear(world, agents, rng);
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

  it("drifts tie strengths year over year", () => {
    let world = createSyntheticWorld("drift");
    world = {
      ...world,
      cultures: [{ id: 1, name: "Nordics", color: "#445566" }],
    };
    const rng = createRng("drift-run");
    const [a, b] = spawnCohort(world, createRng("drift-spawn"), { count: 2 });
    let agents: readonly Person[] = [
      {
        ...a!,
        burgId: 1,
        cultureId: 1,
        age: 30,
        agenda: "stay",
        ties: [{ otherId: b!.id, kind: "friend", strength: 0.4 }],
      },
      {
        ...b!,
        burgId: 1,
        cultureId: 1,
        age: 30,
        agenda: "stay",
        ties: [{ otherId: a!.id, kind: "friend", strength: 0.4 }],
      },
    ];

    const before = agents[0]!.ties[0]!.strength;
    for (let i = 0; i < 3; i += 1) {
      world = tick(world, rng);
      const result = tickAgentsYear(world, agents, rng);
      world = result.world;
      agents = result.agents;
    }
    const after = agents.find((p) => p.id === a!.id)?.ties.find((t) => t.otherId === b!.id);
    expect(after).toBeDefined();
    expect(after!.strength).not.toBe(before);
  });

  it("biases migration toward kin burg over a richer decoy", () => {
    let world = createSyntheticWorld("kin-pull");
    // Third burg: richer decoy in state 2; kin waits in poorer Beta.
    world = {
      ...world,
      meta: { ...world.meta, year: 2 },
      burgs: [
        ...world.burgs,
        {
          id: 3,
          name: "Gamma",
          cellId: 2,
          stateId: 2,
          x: 60,
          y: 55,
          population: 8,
          capital: false,
          wealth: 48,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
        },
      ],
      events: [
        {
          id: "1-war-1",
          year: 1,
          kind: "war",
          title: "War",
          body: "Fighting.",
          payload: { stateId: 1, attacker: 2, defender: 1 },
        },
      ],
    };
    const seeded = spawnCohort(world, createRng("kin-spawn"), { count: 2 });
    const host = seeded[0]!;
    const guest = seeded[1]!;

    let kinHits = 0;
    let decoyHits = 0;
    for (let i = 0; i < 24; i += 1) {
      const agents: readonly Person[] = [
        {
          ...host,
          burgId: 2,
          age: 28,
          agenda: "stay",
          needs: { food: 0.5, safety: 0.8, belonging: 0.5, status: 0.5 },
          ties: [],
        },
        {
          ...guest,
          burgId: 1,
          age: 28,
          agenda: "flee",
          needs: { food: 0.5, safety: 0.1, belonging: 0.5, status: 0.5 },
          ties: [{ otherId: host.id, kind: "kin", strength: 0.8 }],
        },
      ];
      const year = 2 + i;
      const localWorld = {
        ...world,
        meta: { ...world.meta, year },
        events: [
          {
            id: `${year - 1}-war-keep`,
            year: year - 1,
            kind: "war" as const,
            title: "War",
            body: "Fighting.",
            payload: { stateId: 1, attacker: 2, defender: 1 },
          },
        ],
      };
      const result = tickAgentsYear(localWorld, agents, createRng(`kin-pull-${i}`));
      const mover = result.agents.find((p) => p.id === guest.id);
      if (mover?.burgId === 2) kinHits += 1;
      if (mover?.burgId === 3) decoyHits += 1;
    }
    expect(kinHits + decoyHits).toBeGreaterThan(0);
    expect(kinHits).toBeGreaterThan(decoyHits);
  });

  it("emits auto skirmish for co-located rivals (boosted by war)", () => {
    const base = createSyntheticWorld("rival-beat");
    const [a, b] = spawnCohort(base, createRng("rival-spawn"), { count: 2 });
    const wealthBefore = base.burgs.map((burg) => burg.wealth);

    let sawSkirmish = false;
    for (let i = 0; i < 60; i += 1) {
      const year = base.meta.year + 1 + i;
      const world = {
        ...base,
        meta: { ...base.meta, year },
        cultures: [{ id: 1, name: "Nordics", color: "#445566" }],
        events: [
          {
            id: `${year - 1}-war-keep`,
            year: year - 1,
            kind: "war" as const,
            title: "War",
            body: "Fighting.",
            payload: { stateId: 1, attacker: 2, defender: 1 },
          },
        ],
      };
      const agents: readonly Person[] = [
        {
          ...a!,
          burgId: 1,
          cultureId: 1,
          age: 30,
          agenda: "stay",
          needs: { food: 0.7, safety: 0.9, belonging: 0.6, status: 0.6 },
          ties: [{ otherId: b!.id, kind: "rival", strength: -0.5 }],
        },
        {
          ...b!,
          burgId: 1,
          cultureId: 1,
          age: 30,
          agenda: "stay",
          needs: { food: 0.7, safety: 0.9, belonging: 0.6, status: 0.6 },
          ties: [{ otherId: a!.id, kind: "rival", strength: -0.5 }],
        },
      ];
      const result = tickAgentsYear(world, agents, createRng(`rival-beat-${i}`));
      expect(result.world.burgs.map((burg) => burg.wealth)).toEqual(wealthBefore);
      if (
        result.world.events.some(
          (e) => e.kind === "life" && e.payload.flavour === "skirmish",
        )
      ) {
        sawSkirmish = true;
        break;
      }
    }
    expect(sawSkirmish).toBe(true);
  });

  it("emits auto dialogue for co-located friends", () => {
    const base = createSyntheticWorld("friend-talk");
    const [a, b] = spawnCohort(base, createRng("friend-spawn"), { count: 2 });

    let sawParley = false;
    for (let i = 0; i < 60; i += 1) {
      const world = {
        ...base,
        meta: { ...base.meta, year: base.meta.year + 1 + i },
        cultures: [{ id: 1, name: "Nordics", color: "#445566" }],
        events: [],
      };
      const agents: readonly Person[] = [
        {
          ...a!,
          burgId: 1,
          cultureId: 1,
          age: 30,
          agenda: "stay",
          needs: { food: 0.7, safety: 0.9, belonging: 0.6, status: 0.6 },
          ties: [{ otherId: b!.id, kind: "friend", strength: 0.5 }],
        },
        {
          ...b!,
          burgId: 1,
          cultureId: 1,
          age: 30,
          agenda: "stay",
          needs: { food: 0.7, safety: 0.9, belonging: 0.6, status: 0.6 },
          ties: [{ otherId: a!.id, kind: "friend", strength: 0.5 }],
        },
      ];
      const result = tickAgentsYear(world, agents, createRng(`friend-talk-${i}`));
      const event = result.world.events.find(
        (e) => e.kind === "life" && e.payload.flavour === "parley",
      );
      if (event) {
        sawParley = true;
        expect(event.body).toMatch(/:/);
        break;
      }
    }
    expect(sawParley).toBe(true);
  });

  it("accrues purse on work without mutating burg wealth", () => {
    let world = createSyntheticWorld("work-purse");
    const burgWealthBefore = world.burgs.map((b) => b.wealth);
    const seeded = spawnCohort(world, createRng("work-spawn"), { count: 4 }).map((p) => ({
      ...p,
      age: 30,
      agenda: "work" as const,
      needs: { food: 0.4, safety: 0.8, belonging: 0.5, status: 0.2 },
      purse: 0,
      inventory: [],
    }));

    let agents: readonly Person[] = seeded;
    let sawWork = false;
    let purseGrew = false;
    for (let i = 0; i < 30; i += 1) {
      world = { ...world, meta: { ...world.meta, year: world.meta.year + 1 } };
      const beforePurse = new Map(agents.map((a) => [a.id, a.purse]));
      const result = tickAgentsYear(world, agents, createRng(`work-purse-${i}`));
      world = result.world;
      agents = result.agents;
      expect(world.burgs.map((b) => b.wealth)).toEqual(burgWealthBefore);
      if (world.events.some((e) => e.kind === "life" && e.payload.flavour === "work")) {
        sawWork = true;
      }
      for (const person of agents) {
        if ((beforePurse.get(person.id) ?? 0) < person.purse) purseGrew = true;
        expect(person.inventory.length).toBeLessThanOrEqual(4);
      }
      if (sawWork && purseGrew) break;
    }
    expect(sawWork).toBe(true);
    expect(purseGrew).toBe(true);
    expect(workPurseDelta(80, "trader")).toBeGreaterThan(workPurseDelta(80, "farmer"));
  });

  it("tags life events with season and ages once per macro year (O3)", () => {
    const base = createSyntheticWorld("season-tag");
    const seeded = spawnCohort(base, createRng("season-spawn"), { count: 8 });
    const rng = createRng("season-run");
    let world = tick(base, rng);
    const result = tickAgentsYear(world, seeded, rng);
    const life = result.world.events.filter((e) => e.kind === "life");
    for (const event of life) {
      expect(event.season).toBeGreaterThanOrEqual(0);
      expect(event.season).toBeLessThan(SEASONS_PER_YEAR);
      expect(event.id).toMatch(/-s[0-3]-life-/);
    }
    for (const person of result.agents) {
      const orig = seeded.find((s) => s.id === person.id);
      if (orig) expect(person.age).toBe(orig.age + 1);
    }
  });

  it("caps life events at 12 across all seasons (O3)", () => {
    let world = createSyntheticWorld("season-cap");
    world = runYears(world, 6, "season-cap-macro");
    const rng = createRng("season-cap-agents");
    let agents = spawnCohort(world, rng, { count: 12 });
    let maxLife = 0;
    for (let i = 0; i < 20; i += 1) {
      world = tick(world, rng);
      const before = world.events.length;
      const result = tickAgentsYear(world, agents, rng);
      world = result.world;
      agents = result.agents;
      const fresh = world.events.slice(before).filter((e) => e.kind === "life");
      maxLife = Math.max(maxLife, fresh.length);
      expect(fresh.length).toBeLessThanOrEqual(12);
    }
    expect(maxLife).toBeGreaterThan(0);
  });

  it("migrates a person at most once per year across seasons (O3)", () => {
    const base = createSyntheticWorld("migrate-once");
    const [guest] = spawnCohort(base, createRng("migrate-once-spawn"), { count: 1 });
    const person: Person = {
      ...guest!,
      age: 28,
      agenda: "flee",
      needs: { food: 0.5, safety: 0.05, belonging: 0.5, status: 0.5 },
      ties: [],
    };
    const world = {
      ...base,
      meta: { ...base.meta, year: 3 },
      events: [
        {
          id: "2-war-1",
          year: 2,
          kind: "war" as const,
          title: "War",
          body: "Fighting.",
          payload: { stateId: 1, attacker: 2, defender: 1 },
        },
      ],
    };
    const scratch = createAgentSeasonScratch();
    let agents: readonly Person[] = [person];
    let moves = 0;
    let currentBurg = person.burgId;
    for (let s = 0; s < SEASONS_PER_YEAR; s += 1) {
      const result = tickAgents(world, agents, createRng(`migrate-once-${s}`), {
        season: s as 0 | 1 | 2 | 3,
        scratch,
        yearClose: s === SEASONS_PER_YEAR - 1,
      });
      agents = result.agents;
      const live = agents[0];
      if (live && live.burgId !== currentBurg) {
        moves += 1;
        currentBurg = live.burgId;
      }
    }
    expect(moves).toBeLessThanOrEqual(1);
  });

  it("does not roll mortality outside yearClose (O3)", () => {
    const base = createSyntheticWorld("mortal-season");
    const elders = spawnCohort(base, createRng("mortal-season-spawn"), {
      count: 8,
    }).map((p, i) => ({ ...p, age: 95 + i }));
    const scratch = createAgentSeasonScratch();
    const world = { ...base, meta: { ...base.meta, year: 4 } };
    const mid = tickAgents(world, elders, createRng("mortal-mid"), {
      season: 1,
      scratch,
      yearClose: false,
    });
    expect(mid.agents).toHaveLength(elders.length);
    expect(
      mid.world.events.some((e) => e.kind === "life" && e.payload.flavour === "death"),
    ).toBe(false);
  });
});
