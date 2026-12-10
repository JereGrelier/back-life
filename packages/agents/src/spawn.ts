import {
  assertCohort,
  type Needs,
  type Person,
  type Rng,
  type World,
} from "@back-life/shared";
import { pickPersonName } from "./names.js";

export const COHORT_TARGET = 12;
export const COHORT_MAX = 24;
const DEFAULT_COUNT = COHORT_TARGET;

const BASE_NEEDS: Needs = {
  food: 0.65,
  safety: 0.7,
  belonging: 0.55,
  status: 0.45,
};

export interface SpawnOptions {
  readonly count?: number;
}

/** Seed a notable cohort anchored on burgs (capital-biased). */
export function spawnCohort(
  world: World,
  rng: Rng,
  options: SpawnOptions = {},
): readonly Person[] {
  const burgs = world.burgs.filter((b) => b.id > 0);
  if (burgs.length === 0) return [];

  const want = Math.max(1, Math.min(options.count ?? DEFAULT_COUNT, COHORT_MAX));
  const usedNames = new Set<string>();
  const agents: Person[] = [];

  for (let i = 0; i < want; i += 1) {
    const burg = pickBurg(burgs, rng);
    agents.push(
      makePerson({
        id: i + 1,
        world,
        burg,
        rng,
        usedNames,
        age: 16 + rng.nextInt(40),
      }),
    );
  }

  assertCohort(agents);
  return agents;
}

/** Monotonic id — never reuse ids that still appear in the life journal. */
export function nextPersonId(
  agents: readonly Person[],
  world?: World,
): number {
  let max = 0;
  for (const person of agents) {
    if (person.id > max) max = person.id;
  }
  if (world) {
    for (const event of world.events) {
      if (event.kind !== "life") continue;
      for (const key of ["personId", "otherId"] as const) {
        const value = event.payload[key];
        if (typeof value === "number" && value > max) max = value;
      }
    }
  }
  return max + 1;
}

/** Newborn / immigrant person for mid-sim births. */
export function birthPerson(
  world: World,
  parent: Person,
  agents: readonly Person[],
  rng: Rng,
): Person | null {
  const burg = world.burgs.find((b) => b.id === parent.burgId);
  if (!burg || burg.id <= 0) return null;
  const usedNames = new Set(agents.map((a) => a.name));
  return makePerson({
    id: nextPersonId(agents, world),
    world,
    burg,
    rng,
    usedNames,
    age: 0,
    cultureId: parent.cultureId,
  });
}

function makePerson(args: {
  readonly id: number;
  readonly world: World;
  readonly burg: World["burgs"][number];
  readonly rng: Rng;
  readonly usedNames: Set<string>;
  readonly age: number;
  readonly cultureId?: number;
}): Person {
  const cell = args.world.cells.find((c) => c.id === args.burg.cellId);
  const cultureId = args.cultureId ?? cell?.cultureId ?? 0;
  const culture =
    cultureId > 0 ? args.world.cultures.find((c) => c.id === cultureId) : undefined;
  const name = pickPersonName(args.rng, culture, args.usedNames, args.burg.name);
  args.usedNames.add(name);
  return {
    id: args.id,
    name,
    burgId: args.burg.id,
    age: args.age,
    cultureId,
    needs: jitterNeeds(BASE_NEEDS, args.rng),
    agenda: "stay",
    ties: [],
  };
}

function pickBurg(
  burgs: World["burgs"],
  rng: Rng,
): World["burgs"][number] {
  const capitals = burgs.filter((b) => b.capital);
  const pool = capitals.length > 0 && rng.chance(0.55) ? capitals : burgs;
  // Wealth-weighted soft bias
  const weights = pool.map((b) => Math.max(1, b.population + b.wealth * 0.05));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i]!;
    if (roll <= 0) return pool[i]!;
  }
  return pool[pool.length - 1]!;
}

function jitterNeeds(base: Needs, rng: Rng): Needs {
  const j = () => (rng.next() - 0.5) * 0.2;
  return {
    food: clamp01(base.food + j()),
    safety: clamp01(base.safety + j()),
    belonging: clamp01(base.belonging + j()),
    status: clamp01(base.status + j()),
  };
}

function clamp01(v: number): number {
  if (v < 0) return 0;
  if (v > 1) return 1;
  return v;
}
