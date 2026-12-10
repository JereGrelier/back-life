import {
  assertCohort,
  type Needs,
  type Person,
  type Rng,
  type World,
} from "@back-life/shared";
import { pickPersonName } from "./names.js";

const DEFAULT_COUNT = 12;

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

  const want = Math.max(1, Math.min(options.count ?? DEFAULT_COUNT, 24));
  const usedNames = new Set<string>();
  const agents: Person[] = [];

  for (let i = 0; i < want; i += 1) {
    const burg = pickBurg(burgs, rng);
    const cell = world.cells.find((c) => c.id === burg.cellId);
    const cultureId = cell?.cultureId ?? 0;
    const culture =
      cultureId > 0 ? world.cultures.find((c) => c.id === cultureId) : undefined;
    const name = pickPersonName(rng, culture, usedNames, burg.name);
    usedNames.add(name);

    agents.push({
      id: i + 1,
      name,
      burgId: burg.id,
      age: 16 + rng.nextInt(40),
      cultureId,
      needs: jitterNeeds(BASE_NEEDS, rng),
      agenda: "stay",
      ties: [],
    });
  }

  assertCohort(agents);
  return agents;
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
