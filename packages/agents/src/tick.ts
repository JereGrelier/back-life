import {
  assertCohort,
  clampNeed,
  MAX_INVENTORY,
  SEASONS_PER_YEAR,
  type Agenda,
  type InventoryItem,
  type Job,
  type Person,
  type Relation,
  type Rng,
  type SeasonIndex,
  type SimEvent,
  type World,
} from "@back-life/shared";
import {
  narrateAgendaShift,
  narrateBirth,
  narrateDeath,
  narrateDialogue,
  narrateFlee,
  narrateMeet,
  narrateMigrate,
  narrateQuarrel,
  narrateSkirmish,
  narrateWork,
  type LifeShock,
} from "./narrate.js";
import { HOT_MAX, HOT_TARGET } from "./roster.js";
import { birthPerson } from "./spawn.js";

/** Soft cap on life events emitted per year across the cohort (raised for O1+O2). */
const MAX_LIFE_EVENTS_PER_YEAR = 12;
const ADULT_MIN = 16;
const ADULT_MAX = 52;
const SEASON_SCALE = 1 / SEASONS_PER_YEAR;

export interface AgentTickResult {
  readonly agents: readonly Person[];
  readonly world: World;
}

/** Mutable year-scoped counters shared across the 4 seasonal slices (O3). */
export interface AgentSeasonScratch {
  lifeEventsThisYear: number;
  readonly migratedPersonIds: Set<number>;
}

export interface AgentTickOptions {
  /** Cold roster ids — births must not reuse these (O4). */
  readonly roster?: ReadonlyArray<{ readonly id: number }>;
  /** Season index within the macro year (O3). */
  readonly season: SeasonIndex;
  /** Shared year counters (life cap, migrate-once). */
  readonly scratch: AgentSeasonScratch;
  /** True on season 3 — age, mortality, births run once per year. */
  readonly yearClose: boolean;
}

export type AgentYearOptions = Pick<AgentTickOptions, "roster">;

export function createAgentSeasonScratch(): AgentSeasonScratch {
  return { lifeEventsThisYear: 0, migratedPersonIds: new Set() };
}

/**
 * Full agent year: four seasonal slices after the annual macro tick (O3).
 * Age / mortality / births only on the closing season.
 */
export function tickAgentsYear(
  world: World,
  agents: readonly Person[],
  rng: Rng,
  options: AgentYearOptions = {},
): AgentTickResult {
  const scratch = createAgentSeasonScratch();
  let nextWorld = world;
  let nextAgents = agents;
  for (let s = 0; s < SEASONS_PER_YEAR; s += 1) {
    const season = s as SeasonIndex;
    const result = tickAgents(nextWorld, nextAgents, rng, {
      roster: options.roster,
      season,
      scratch,
      yearClose: season === SEASONS_PER_YEAR - 1,
    });
    nextWorld = result.world;
    nextAgents = result.agents;
  }
  return { agents: nextAgents, world: nextWorld };
}

/**
 * One seasonal agent slice. Prefer `tickAgentsYear` from the UI step.
 * Does not rewrite burg populations (macro remains source of truth).
 */
export function tickAgents(
  world: World,
  agents: readonly Person[],
  rng: Rng,
  options: AgentTickOptions,
): AgentTickResult {
  assertCohort(agents);
  if (agents.length === 0) {
    return { agents, world };
  }

  const year = world.meta.year;
  const season = options.season;
  const scratch = options.scratch;
  const yearClose = options.yearClose;
  const dangerByState = recentDanger(world);
  const boomByState = recentBoom(world);
  const shockByState = recentShock(world);

  let eventSeq = 0;
  const newEvents: SimEvent[] = [];
  const pushLife = (
    title: string,
    body: string,
    payload: SimEvent["payload"],
  ): boolean => {
    if (scratch.lifeEventsThisYear >= MAX_LIFE_EVENTS_PER_YEAR) return false;
    scratch.lifeEventsThisYear += 1;
    eventSeq += 1;
    newEvents.push({
      id: `${year}-s${season}-life-${eventSeq}`,
      year,
      season,
      kind: "life",
      title,
      body,
      payload,
    });
    return true;
  };

  // Needs each season; age +1 only at year close.
  let next: Person[] = agents.map((person) => {
    const burg = world.burgs.find((b) => b.id === person.burgId);
    const stateId = burg?.stateId ?? 0;
    const danger = dangerByState.get(stateId) ?? 0;
    const boom = boomByState.get(stateId) ?? 0;
    const wealthNorm = burg ? Math.min(1, burg.wealth / 80) : 0.3;
    const popNorm = burg ? Math.min(1, burg.population / 10) : 0.3;
    const age = yearClose ? person.age + 1 : person.age;

    const needs = {
      food: clampNeed(
        person.needs.food +
          ((boom > 0 ? 0.08 : -0.03) + (wealthNorm - 0.4) * 0.1) * SEASON_SCALE,
      ),
      safety: clampNeed(
        person.needs.safety + (-danger * 0.25 + 0.04) * SEASON_SCALE,
      ),
      belonging: clampNeed(
        person.needs.belonging +
          (person.ties.length > 0 ? 0.04 : -0.03) * SEASON_SCALE,
      ),
      status: clampNeed(
        person.needs.status + (popNorm - 0.35) * 0.08 * SEASON_SCALE,
      ),
    };

    const agenda =
      age < ADULT_MIN ? "stay" : pickAgenda(needs, danger, rng, person.job);
    return {
      ...person,
      age,
      needs,
      agenda,
    };
  });

  // Tie drift before mortality — dead ties are pruned after.
  {
    const byId = indexById(next);
    next = next.map((person) => ({
      ...person,
      ties: person.ties.map((tie) =>
        driftTie(tie, person, byId.get(tie.otherId), rng, SEASON_SCALE),
      ),
    }));
  }

  // Mortality once per year (year close), before agendas.
  if (yearClose) {
    const survivors: Person[] = [];
    const deadIds = new Set<number>();
    for (const person of next) {
      const burg = world.burgs.find((b) => b.id === person.burgId);
      const stateId = burg?.stateId ?? 0;
      const danger = dangerByState.get(stateId) ?? 0;
      if (rng.chance(deathChance(person, danger))) {
        deadIds.add(person.id);
        const text = narrateDeath(person, burg?.name ?? "a town", rng, {
          shock: shockByState.get(stateId) ?? null,
        });
        pushLife(text.title, text.body, {
          personId: person.id,
          burgId: person.burgId,
          flavour: "death",
        });
        continue;
      }
      survivors.push(person);
    }
    next = survivors.map((person) =>
      deadIds.size === 0
        ? person
        : {
            ...person,
            ties: person.ties.filter((t) => !deadIds.has(t.otherId)),
          },
    );
  }

  // Agenda execution pass
  const byBurg = indexByBurg(next);
  const updated = new Map<number, Person>();

  for (const person of next) {
    const current = updated.get(person.id) ?? person;
    const burg = world.burgs.find((b) => b.id === current.burgId);
    const burgName = burg?.name ?? "a town";
    const stateId = burg?.stateId ?? 0;
    const shock = shockByState.get(stateId) ?? null;
    const culture = cultureNameOf(world, current);
    const opts = { cultureName: culture, shock };

    if (
      (current.agenda === "flee" || current.agenda === "migrate") &&
      !scratch.migratedPersonIds.has(current.id)
    ) {
      const dest = pickDestination(
        world,
        current,
        next,
        updated,
        rng,
        current.agenda === "flee",
      );
      if (dest && dest.id !== current.burgId) {
        const fromName = burgName;
        const text =
          current.agenda === "flee"
            ? narrateFlee(current, fromName, dest.name, rng, opts)
            : narrateMigrate(current, fromName, dest.name, rng, opts);
        pushLife(text.title, text.body, {
          personId: current.id,
          burgId: dest.id,
          fromBurgId: current.burgId,
          flavour: current.agenda,
        });
        scratch.migratedPersonIds.add(current.id);
        updated.set(current.id, {
          ...current,
          burgId: dest.id,
          agenda: "stay",
          needs: {
            ...current.needs,
            safety: clampNeed(current.needs.safety + 0.12),
            belonging: clampNeed(current.needs.belonging - 0.08),
          },
        });
        continue;
      }
    }

    if (current.agenda === "court") {
      const peers = (byBurg.get(current.burgId) ?? []).filter((p) => p.id !== current.id);
      if (peers.length > 0) {
        const other = peers[rng.nextInt(peers.length)]!;
        const otherLive = updated.get(other.id) ?? other;
        if (!hasTie(current, other.id) && rng.chance(0.55 * SEASON_SCALE)) {
          const kind = rng.chance(0.72) ? "friend" : "rival";
          const strength = kind === "friend" ? 0.35 + rng.next() * 0.4 : -(0.3 + rng.next() * 0.4);
          const text = narrateMeet(current, otherLive, burgName, kind, rng, opts);
          pushLife(text.title, text.body, {
            personId: current.id,
            otherId: otherLive.id,
            burgId: current.burgId,
            flavour: kind,
          });
          updated.set(current.id, {
            ...current,
            ties: upsertTie(current.ties, {
              otherId: otherLive.id,
              kind,
              strength,
            }),
            needs: {
              ...current.needs,
              belonging: clampNeed(
                current.needs.belonging + (kind === "friend" ? 0.1 : -0.05),
              ),
            },
            agenda: "stay",
          });
          updated.set(otherLive.id, {
            ...otherLive,
            ties: upsertTie(otherLive.ties, {
              otherId: current.id,
              kind,
              strength,
            }),
          });
          continue;
        }
      }
    }

    if (current.agenda === "work" && rng.chance(0.4 * SEASON_SCALE)) {
      const burgWealth = world.burgs.find((b) => b.id === current.burgId)?.wealth ?? 0;
      const purseDelta = workPurseDelta(burgWealth, current.job);
      const nextPurse = Math.min(9999, current.purse + purseDelta);
      const inventory = maybeGainItem(current, rng);
      const text = narrateWork(current, burgName, rng, {
        ...opts,
        purseDelta,
        gainedItem: inventory !== current.inventory ? inventory[inventory.length - 1] : null,
      });
      pushLife(text.title, text.body, {
        personId: current.id,
        burgId: current.burgId,
        flavour: "work",
        job: current.job,
        purseDelta,
      });
      updated.set(current.id, {
        ...current,
        purse: nextPurse,
        inventory,
        needs: {
          ...current.needs,
          status: clampNeed(current.needs.status + 0.1),
          food: clampNeed(current.needs.food + 0.05),
        },
        agenda: "stay",
      });
      continue;
    }

    if (
      person.agenda !== current.agenda &&
      current.agenda !== "stay" &&
      rng.chance(0.25 * SEASON_SCALE)
    ) {
      const text = narrateAgendaShift(current, current.agenda, burgName, rng, opts);
      pushLife(text.title, text.body, {
        personId: current.id,
        burgId: current.burgId,
        flavour: current.agenda,
      });
    }

    if (!updated.has(current.id)) {
      updated.set(current.id, current);
    }
  }

  next = next.map((p) => updated.get(p.id) ?? p);

  // O2: auto combat / dialogue for co-located friend/rival ties (no turn UI).
  {
    const seenPairs = new Set<string>();
    const followUps = new Map<number, Person>();
    for (const person of next) {
      const tieTargets = (followUps.get(person.id) ?? person).ties
        .filter((t) => t.kind !== "kin")
        .map((t) => t.otherId);
      for (const otherId of tieTargets) {
        if (scratch.lifeEventsThisYear >= MAX_LIFE_EVENTS_PER_YEAR) break;
        const live = followUps.get(person.id) ?? person;
        const tie = live.ties.find((t) => t.otherId === otherId);
        if (!tie || tie.kind === "kin") continue;
        const otherBase = next.find((p) => p.id === otherId);
        if (!otherBase) continue;
        const other = followUps.get(otherBase.id) ?? otherBase;
        if (other.burgId !== live.burgId) continue;
        const key =
          live.id < other.id ? `${live.id}:${other.id}` : `${other.id}:${live.id}`;
        if (seenPairs.has(key)) continue;
        seenPairs.add(key);

        const burg = world.burgs.find((b) => b.id === live.burgId);
        const stateId = burg?.stateId ?? 0;
        const danger = dangerByState.get(stateId) ?? 0;
        const shock = shockByState.get(stateId) ?? null;
        const warBoost = shock === "war" || shock === "plague" ? 0.14 : danger * 0.08;

        let flavour: "skirmish" | "parley" | "quarrel";
        let chance: number;
        if (tie.kind === "rival") {
          flavour = rng.chance(0.72) ? "skirmish" : "quarrel";
          chance = (0.18 + warBoost) * SEASON_SCALE;
        } else {
          flavour = "parley";
          chance = 0.14 * SEASON_SCALE;
        }
        if (!rng.chance(chance)) continue;

        const burgName = burg?.name ?? "a town";
        const culture = cultureNameOf(world, live);
        const narrateOpts = { cultureName: culture, shock };
        const severe = flavour === "skirmish" && rng.chance(0.18 + warBoost * 0.5);
        const text =
          flavour === "skirmish"
            ? narrateSkirmish(live, other, burgName, rng, { ...narrateOpts, severe })
            : flavour === "parley"
              ? narrateDialogue(live, other, burgName, rng, narrateOpts)
              : narrateQuarrel(live, other, burgName, rng, narrateOpts);

        if (
          !pushLife(text.title, text.body, {
            personId: live.id,
            otherId: other.id,
            burgId: live.burgId,
            flavour,
            ...(severe ? { severe: true } : {}),
          })
        ) {
          continue;
        }

        const strengthDelta =
          flavour === "parley" ? 0.08 : flavour === "quarrel" ? -0.06 : -0.12;
        const latestLive = followUps.get(live.id) ?? live;
        const latestTie = latestLive.ties.find((t) => t.otherId === other.id) ?? tie;
        const liveNeeds =
          flavour === "parley"
            ? {
                ...latestLive.needs,
                belonging: clampNeed(latestLive.needs.belonging + 0.05),
              }
            : flavour === "skirmish"
              ? {
                  ...latestLive.needs,
                  safety: clampNeed(latestLive.needs.safety - (severe ? 0.12 : 0.05)),
                  belonging: clampNeed(latestLive.needs.belonging - 0.04),
                  status: clampNeed(latestLive.needs.status + 0.03),
                }
              : {
                  ...latestLive.needs,
                  belonging: clampNeed(latestLive.needs.belonging - 0.03),
                };

        followUps.set(latestLive.id, {
          ...latestLive,
          ties: upsertTie(latestLive.ties, {
            ...latestTie,
            strength: clampStrength(latestTie.strength + strengthDelta),
          }),
          needs: liveNeeds,
        });

        const latestOther = followUps.get(other.id) ?? other;
        const otherTie = latestOther.ties.find((t) => t.otherId === live.id);
        const otherNeeds =
          flavour === "skirmish"
            ? {
                ...latestOther.needs,
                safety: clampNeed(latestOther.needs.safety - (severe ? 0.18 : 0.07)),
                belonging: clampNeed(latestOther.needs.belonging - 0.04),
              }
            : flavour === "parley"
              ? {
                  ...latestOther.needs,
                  belonging: clampNeed(latestOther.needs.belonging + 0.04),
                }
              : latestOther.needs;
        followUps.set(latestOther.id, {
          ...latestOther,
          ...(otherTie
            ? {
                ties: upsertTie(latestOther.ties, {
                  ...otherTie,
                  strength: clampStrength(otherTie.strength + strengthDelta),
                }),
              }
            : {}),
          needs: otherNeeds,
        });
      }
    }
    if (followUps.size > 0) {
      next = next.map((p) => followUps.get(p.id) ?? p);
    }
  }

  // Soft replenishment — births once per year toward the hot target size.
  if (yearClose && next.length < HOT_MAX) {
    const underTarget = next.length < HOT_TARGET;
    const tryBirth = underTarget ? rng.chance(0.42) : rng.chance(0.06);
    if (tryBirth) {
      const parents = next.filter(
        (p) => p.age >= ADULT_MIN && p.age <= ADULT_MAX,
      );
      if (parents.length > 0) {
        const parent = parents[rng.nextInt(parents.length)]!;
        const child = birthPerson(
          { ...world, events: [...world.events, ...newEvents] },
          parent,
          next,
          rng,
          options.roster,
        );
        if (child) {
          const burg = world.burgs.find((b) => b.id === parent.burgId);
          const text = narrateBirth(child, parent, burg?.name ?? "a town", rng);
          pushLife(text.title, text.body, {
            personId: child.id,
            otherId: parent.id,
            burgId: child.burgId,
            flavour: "birth",
          });
          const kinChild: Person = {
            ...child,
            ties: [{ otherId: parent.id, kind: "kin", strength: 0.7 }],
          };
          const parentLive = next.find((p) => p.id === parent.id) ?? parent;
          const withKinParent: Person = {
            ...parentLive,
            ties: upsertTie(parentLive.ties, {
              otherId: child.id,
              kind: "kin",
              strength: 0.7,
            }),
          };
          next = next.map((p) => (p.id === parent.id ? withKinParent : p));
          next = [...next, kinChild];
        }
      }
    }
  }

  assertCohort(next);

  // Do not re-trim the shared macro journal here — sim-core already caps events.
  const events =
    newEvents.length === 0 ? world.events : [...world.events, ...newEvents];

  return {
    agents: next,
    world: events === world.events ? world : { ...world, events },
  };
}

/** Annual death probability from age, hardship, and local danger. */
function deathChance(person: Person, danger: number): number {
  const hardship =
    (1 - person.needs.food) * 0.045 +
    (1 - person.needs.safety) * 0.035 +
    danger * 0.07;

  if (person.age < ADULT_MIN) {
    return Math.min(0.1, 0.002 + hardship);
  }

  let p = 0.004 + hardship;
  if (person.age >= 55) p += (person.age - 55) * 0.01;
  if (person.age >= 75) p += (person.age - 75) * 0.025;
  if (person.age >= 90) p += 0.2;
  return Math.min(0.65, p);
}

function pickAgenda(
  needs: Person["needs"],
  danger: number,
  rng: Rng,
  job: Job,
): Agenda {
  if (danger > 0.6 || needs.safety < 0.35) {
    return rng.chance(0.7) ? "flee" : "migrate";
  }
  const workBias = jobWorkBias(job);
  const scores: { agenda: Agenda; score: number }[] = [
    { agenda: "stay", score: 0.35 + needs.belonging * 0.3 },
    {
      agenda: "work",
      score: (1 - needs.status) * 0.55 + (1 - needs.food) * 0.2 + workBias,
    },
    { agenda: "court", score: (1 - needs.belonging) * 0.7 },
    { agenda: "migrate", score: (1 - needs.food) * 0.35 + (1 - needs.status) * 0.2 },
    { agenda: "flee", score: (1 - needs.safety) * 0.5 },
  ];
  // Softmax-ish: pick weighted
  const shifted = scores.map((s) => ({
    ...s,
    score: Math.max(0.05, s.score + rng.next() * 0.08),
  }));
  const total = shifted.reduce((sum, s) => sum + s.score, 0);
  let roll = rng.next() * total;
  for (const entry of shifted) {
    roll -= entry.score;
    if (roll <= 0) return entry.agenda;
  }
  return "stay";
}

function jobWorkBias(job: Job): number {
  switch (job) {
    case "farmer":
    case "smith":
    case "laborer":
      return 0.22;
    case "clerk":
    case "trader":
      return 0.16;
    case "soldier":
      return 0.1;
    default:
      return 0.12;
  }
}

/** Purse accrual from burg wealth (read-only — never mutates the burg). */
export function workPurseDelta(burgWealth: number, job: Job): number {
  const jobMult =
    job === "trader" ? 1.4 : job === "clerk" || job === "smith" ? 1.15 : 1;
  return Math.max(1, Math.round(Math.max(0, burgWealth) * 0.025 * jobMult));
}

const JOB_ITEM_LABELS: Record<Job, readonly string[]> = {
  farmer: ["Sack of grain", "Hoe", "Seed pouch"],
  smith: ["Iron billet", "Hammer", "Tongs"],
  clerk: ["Ledger scrap", "Wax seal", "Quill"],
  soldier: ["Worn blade", "Shield strap", "Drill token"],
  trader: ["Spice pouch", "Cloth bolt", "Coin purse charm"],
  laborer: ["Rope coil", "Wedge", "Work gloves"],
};

function maybeGainItem(person: Person, rng: Rng): readonly InventoryItem[] {
  if (!rng.chance(0.35)) return person.inventory;
  const labels = JOB_ITEM_LABELS[person.job];
  const label = labels[rng.nextInt(labels.length)]!;
  const item: InventoryItem = {
    id: `${person.id}-${person.job}-${label.replace(/\s+/g, "-").toLowerCase()}`,
    label,
    kind: person.job,
  };
  if (person.inventory.some((row) => row.label === label)) return person.inventory;
  if (person.inventory.length < MAX_INVENTORY) {
    return [...person.inventory, item];
  }
  // Replace oldest slot when full.
  return [...person.inventory.slice(1), item];
}

function pickDestination(
  world: World,
  person: Person,
  cohort: readonly Person[],
  updated: ReadonlyMap<number, Person>,
  rng: Rng,
  fleeing: boolean,
): World["burgs"][number] | null {
  const current = world.burgs.find((b) => b.id === person.burgId);
  if (!current) return world.burgs.find((b) => b.id > 0) ?? null;

  const candidates = world.burgs.filter((b) => b.id > 0 && b.id !== current.id);
  if (candidates.length === 0) return null;

  const sameState = candidates.filter((b) => b.stateId === current.stateId);
  const pool =
    fleeing && sameState.length > 0 && rng.chance(0.35)
      ? candidates.filter((b) => b.stateId !== current.stateId)
      : sameState.length > 0 && rng.chance(0.65)
        ? sameState
        : candidates;

  const liveBurg = (otherId: number): number | null => {
    const live = updated.get(otherId) ?? cohort.find((p) => p.id === otherId);
    return live ? live.burgId : null;
  };

  const socialBonus = (burgId: number): number => {
    let bonus = 0;
    for (const tie of person.ties) {
      if (tie.kind === "rival") continue;
      if (liveBurg(tie.otherId) === burgId) {
        bonus += tie.kind === "kin" ? 90 : 35 * Math.max(0.2, Math.abs(tie.strength));
      }
    }
    return bonus;
  };

  // Prefer safer/richer nearby, and burgs where kin/friends already live.
  const ranked = [...pool].sort((a, b) => {
    const da = dist2(current, a);
    const db = dist2(current, b);
    const scoreA = a.wealth * 2 + a.population - Math.sqrt(da) * 0.02 + socialBonus(a.id);
    const scoreB = b.wealth * 2 + b.population - Math.sqrt(db) * 0.02 + socialBonus(b.id);
    return scoreB - scoreA;
  });
  const top = ranked.slice(0, Math.min(4, ranked.length));
  if (top.length === 0) return null;
  // Weight toward better ranks so kin/wealth bias is audible, not diluted.
  const weights = top.map((_, i) => 1 / (i + 1));
  const total = weights.reduce((sum, w) => sum + w, 0);
  let roll = rng.next() * total;
  for (let i = 0; i < top.length; i += 1) {
    roll -= weights[i]!;
    if (roll <= 0) return top[i]!;
  }
  return top[top.length - 1]!;
}

function driftTie(
  tie: Relation,
  person: Person,
  other: Person | undefined,
  rng: Rng,
  scale: number,
): Relation {
  const coLocated = other != null && other.burgId === person.burgId;
  let delta = (rng.next() - 0.5) * 0.06;
  if (tie.kind === "friend") delta += coLocated ? 0.03 : -0.025;
  else if (tie.kind === "rival") delta += coLocated ? -0.04 : 0.015;
  else delta += 0.01; // kin slowly holds
  return { ...tie, strength: clampStrength(tie.strength + delta * scale) };
}

function clampStrength(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (value < -1) return -1;
  if (value > 1) return 1;
  return value;
}

function cultureNameOf(world: World, person: Person): string | undefined {
  if (person.cultureId <= 0) return undefined;
  return world.cultures.find((c) => c.id === person.cultureId)?.name;
}

function dist2(
  a: { readonly x: number; readonly y: number },
  b: { readonly x: number; readonly y: number },
): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return dx * dx + dy * dy;
}

function indexByBurg(agents: readonly Person[]): Map<number, Person[]> {
  const map = new Map<number, Person[]>();
  for (const person of agents) {
    const list = map.get(person.burgId);
    if (list) list.push(person);
    else map.set(person.burgId, [person]);
  }
  return map;
}

function indexById(agents: readonly Person[]): Map<number, Person> {
  return new Map(agents.map((p) => [p.id, p]));
}

function hasTie(person: Person, otherId: number): boolean {
  return person.ties.some((t) => t.otherId === otherId);
}

function upsertTie(ties: readonly Relation[], tie: Relation): readonly Relation[] {
  const without = ties.filter((t) => t.otherId !== tie.otherId);
  return [...without, tie];
}

function recentDanger(world: World): Map<number, number> {
  const map = new Map<number, number>();
  const year = world.meta.year;
  for (const event of world.events) {
    if (event.year < year - 1) continue;
    if (event.kind !== "war" && event.kind !== "plague" && event.kind !== "famine") {
      continue;
    }
    const ids = [
      event.payload.stateId,
      event.payload.attacker,
      event.payload.defender,
      event.payload.a,
      event.payload.b,
    ];
    for (const raw of ids) {
      const id = typeof raw === "number" ? raw : Number(raw);
      if (!Number.isFinite(id) || id <= 0) continue;
      map.set(id, Math.min(1, (map.get(id) ?? 0) + (event.kind === "war" ? 0.55 : 0.4)));
    }
  }
  return map;
}

function recentBoom(world: World): Map<number, number> {
  const map = new Map<number, number>();
  const year = world.meta.year;
  for (const event of world.events) {
    if (event.year < year - 1) continue;
    if (event.kind !== "boom") continue;
    const id = typeof event.payload.stateId === "number" ? event.payload.stateId : 0;
    if (id > 0) map.set(id, 1);
  }
  return map;
}

/** Strongest recent macro shock per state (war > plague > famine). */
function recentShock(world: World): Map<number, LifeShock> {
  const rank: Record<LifeShock, number> = { famine: 1, plague: 2, war: 3 };
  const map = new Map<number, LifeShock>();
  const year = world.meta.year;
  for (const event of world.events) {
    if (event.year < year - 1) continue;
    if (event.kind !== "war" && event.kind !== "plague" && event.kind !== "famine") {
      continue;
    }
    const shock = event.kind as LifeShock;
    const ids = [
      event.payload.stateId,
      event.payload.attacker,
      event.payload.defender,
      event.payload.a,
      event.payload.b,
    ];
    for (const raw of ids) {
      const id = typeof raw === "number" ? raw : Number(raw);
      if (!Number.isFinite(id) || id <= 0) continue;
      const prev = map.get(id);
      if (!prev || rank[shock] >= rank[prev]) map.set(id, shock);
    }
  }
  return map;
}
