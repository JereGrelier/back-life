import {
  assertCohort,
  type ColdNpc,
  type Person,
  type Rng,
  type World,
} from "@back-life/shared";
import { makePerson } from "./spawn.js";

/** Named cold population size (O4). */
export const ROSTER_SIZE = 1000;
/** Soft target for fully simulated hot agents. */
export const HOT_TARGET = 60;
/** Hard cap on hot Person[] length. */
export const HOT_MAX = 80;

export interface SpawnRosterOptions {
  readonly count?: number;
}

/** Seed a compact named roster across burgs (capital / wealth biased). */
export function spawnRoster(
  world: World,
  rng: Rng,
  options: SpawnRosterOptions = {},
): readonly ColdNpc[] {
  const burgs = world.burgs.filter((b) => b.id > 0);
  if (burgs.length === 0) return [];

  const want = Math.max(1, Math.min(options.count ?? ROSTER_SIZE, ROSTER_SIZE));
  const usedNames = new Set<string>();
  const year = world.meta.year;
  const roster: ColdNpc[] = [];

  for (let i = 0; i < want; i += 1) {
    const burg = pickBurg(burgs, rng);
    const cell = world.cells.find((c) => c.id === burg.cellId);
    const cultureId = cell?.cultureId ?? 0;
    // Reuse makePerson for name + job weights, then strip to cold.
    const person = makePerson({
      id: i + 1,
      world,
      burg,
      rng,
      usedNames,
      age: 16 + rng.nextInt(40),
      cultureId,
    });
    const age = person.age;
    roster.push({
      id: person.id,
      name: person.name,
      burgId: person.burgId,
      cultureId: person.cultureId,
      job: person.job,
      birthYear: year - age,
    });
  }

  return roster;
}

export interface SelectHotArgs {
  readonly roster: readonly ColdNpc[];
  readonly world: World;
  readonly previousHot: readonly Person[];
  /** @deprecated Prefer followPersonIds */
  readonly followPersonId?: number | null;
  readonly followPersonIds?: readonly number[];
  readonly rng: Rng;
  readonly target?: number;
  readonly max?: number;
}

function resolveFollowIds(args: SelectHotArgs): readonly number[] {
  if (args.followPersonIds && args.followPersonIds.length > 0) {
    return args.followPersonIds;
  }
  if (args.followPersonId != null) return [args.followPersonId];
  return [];
}

/**
 * Pick hot ids for the coming year.
 * Priority: follow (+ co-burg) → drama/capital/war burgs → wealth-weighted fill.
 */
export function selectHotIds(args: SelectHotArgs): readonly number[] {
  const target = Math.min(args.max ?? HOT_MAX, args.target ?? HOT_TARGET);
  const max = args.max ?? HOT_MAX;
  const byId = new Map(args.roster.map((c) => [c.id, c]));
  const selected: number[] = [];
  const seen = new Set<number>();

  const add = (id: number): void => {
    if (selected.length >= max) return;
    if (seen.has(id) || !byId.has(id)) return;
    seen.add(id);
    selected.push(id);
  };

  const followIds = resolveFollowIds(args);
  const followBurgs = new Set<number>();
  for (const followId of followIds) {
    add(followId);
    const followCold = byId.get(followId);
    if (followCold) followBurgs.add(followCold.burgId);
  }
  if (followBurgs.size > 0) {
    for (const row of args.roster) {
      if (followBurgs.has(row.burgId)) add(row.id);
      if (selected.length >= target) break;
    }
  }

  const dramaticBurgs = dramaticBurgIds(args.world);
  for (const person of args.previousHot) {
    if (selected.length >= target) break;
    const rivalDrama = person.ties.some((t) => t.kind === "rival" && t.strength <= -0.35);
    const cold = byId.get(person.id);
    const burg = cold
      ? args.world.burgs.find((b) => b.id === cold.burgId)
      : undefined;
    if (
      rivalDrama ||
      burg?.capital ||
      (cold && dramaticBurgs.has(cold.burgId))
    ) {
      add(person.id);
    }
  }

  // Keep some continuity from previous hot.
  for (const person of args.previousHot) {
    if (selected.length >= target) break;
    add(person.id);
  }

  // Fill from wealth-weighted roster.
  const remaining = args.roster.filter((c) => !seen.has(c.id));
  while (selected.length < target && remaining.length > 0) {
    const pick = pickWeightedCold(remaining, args.world, args.rng);
    if (!pick) break;
    const idx = remaining.findIndex((c) => c.id === pick.id);
    if (idx >= 0) remaining.splice(idx, 1);
    add(pick.id);
  }

  return selected.slice(0, max);
}

/** Materialize hot Person[] — reuse prior state when id stays hot. */
export function materializeHot(
  roster: readonly ColdNpc[],
  hotIds: readonly number[],
  previousHot: readonly Person[],
  world: World,
  rng: Rng,
): readonly Person[] {
  const prev = new Map(previousHot.map((p) => [p.id, p]));
  const byId = new Map(roster.map((c) => [c.id, c]));
  const year = world.meta.year;
  const hot: Person[] = [];

  for (const id of hotIds) {
    const existing = prev.get(id);
    if (existing) {
      hot.push(existing);
      continue;
    }
    const cold = byId.get(id);
    if (!cold) continue;
    hot.push(promoteToPerson(cold, world, rng, year));
  }

  assertCohort(hot);
  return hot;
}

export function promoteToPerson(
  cold: ColdNpc,
  world: World,
  rng: Rng,
  year: number,
): Person {
  const burg = world.burgs.find((b) => b.id === cold.burgId) ?? world.burgs.find((b) => b.id > 0);
  if (!burg) {
    throw new Error(`Cannot promote cold ${cold.id}: no burg`);
  }
  const age = Math.max(0, year - cold.birthYear);
  const usedNames = new Set<string>([cold.name]);
  const person = makePerson({
    id: cold.id,
    world,
    burg,
    rng,
    usedNames,
    age,
    cultureId: cold.cultureId,
    job: cold.job,
  });
  return { ...person, name: cold.name, burgId: cold.burgId };
}

export function demoteToCold(person: Person, year: number): ColdNpc {
  return {
    id: person.id,
    name: person.name,
    burgId: person.burgId,
    cultureId: person.cultureId,
    job: person.job,
    birthYear: year - person.age,
  };
}

/** Push hot burg/job/name back into roster; append newborns. */
export function syncRosterFromHot(
  roster: readonly ColdNpc[],
  hot: readonly Person[],
  year: number,
): readonly ColdNpc[] {
  const byId = new Map(roster.map((c) => [c.id, c]));
  for (const person of hot) {
    byId.set(person.id, demoteToCold(person, year));
  }
  // Prefer keeping all hot ids; trim cold-only overflow if over cap.
  const hotIds = new Set(hot.map((p) => p.id));
  let next = [...byId.values()].sort((a, b) => a.id - b.id);
  if (next.length > ROSTER_SIZE) {
    const coldOnly = next.filter((c) => !hotIds.has(c.id));
    const keepHot = next.filter((c) => hotIds.has(c.id));
    const room = Math.max(0, ROSTER_SIZE - keepHot.length);
    next = [...keepHot, ...coldOnly.slice(0, room)].sort((a, b) => a.id - b.id);
  }
  return next;
}

/** Prepare hot set for a year: select ids then materialize. */
export function prepareHotYear(args: {
  readonly roster: readonly ColdNpc[];
  readonly world: World;
  readonly previousHot: readonly Person[];
  /** @deprecated Prefer followPersonIds */
  readonly followPersonId?: number | null;
  readonly followPersonIds?: readonly number[];
  readonly rng: Rng;
}): { readonly hot: readonly Person[]; readonly hotIds: readonly number[] } {
  const hotIds = selectHotIds({
    roster: args.roster,
    world: args.world,
    previousHot: args.previousHot,
    followPersonId: args.followPersonId ?? null,
    followPersonIds: args.followPersonIds,
    rng: args.rng,
  });
  const hot = materializeHot(
    args.roster,
    hotIds,
    args.previousHot,
    args.world,
    args.rng,
  );
  return { hot, hotIds };
}

function dramaticBurgIds(world: World): Set<number> {
  const year = world.meta.year;
  const stateHits = new Set<number>();
  for (const event of world.events) {
    if (event.year < year - 1) continue;
    if (event.kind !== "war" && event.kind !== "plague" && event.kind !== "famine") {
      continue;
    }
    for (const key of ["stateId", "attacker", "defender"] as const) {
      const raw = event.payload[key];
      if (typeof raw === "number" && raw > 0) stateHits.add(raw);
    }
  }
  const burgs = new Set<number>();
  for (const burg of world.burgs) {
    if (stateHits.has(burg.stateId) || burg.capital) burgs.add(burg.id);
  }
  return burgs;
}

function pickBurg(
  burgs: World["burgs"],
  rng: Rng,
): World["burgs"][number] {
  const capitals = burgs.filter((b) => b.capital);
  const pool = capitals.length > 0 && rng.chance(0.4) ? capitals : burgs;
  const weights = pool.map((b) => Math.max(1, b.population + b.wealth * 0.05));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i]!;
    if (roll <= 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

function pickWeightedCold(
  pool: ColdNpc[],
  world: World,
  rng: Rng,
): ColdNpc | null {
  if (pool.length === 0) return null;
  const burgById = new Map(world.burgs.map((b) => [b.id, b]));
  const weights = pool.map((c) => {
    const burg = burgById.get(c.burgId);
    return Math.max(1, (burg?.population ?? 1) + (burg?.wealth ?? 0) * 0.05);
  });
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i]!;
    if (roll <= 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}
