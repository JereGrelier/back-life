import {
  assertWorld,
  createRng,
  type Burg,
  type Cell,
  type Culture,
  type Rng,
  type Seed,
  type SimEvent,
  type State,
  type World,
} from "@back-life/shared";
import { narrateEvent, type EventTextContext } from "./eventText.js";

/** Soft journal cap (macro + life). Raise if long runs drop too much history. */
const MAX_EVENTS = 2000;
const MAX_GROWTH = 0.06;
const MAX_DECLINE = -0.1;

type PushEvent = (
  kind: SimEvent["kind"],
  payload?: SimEvent["payload"],
  ctx?: EventTextContext,
) => void;

export function tick(world: World, rng: Rng): World {
  assertWorld(world);
  const year = world.meta.year + 1;
  let eventSeq = 0;
  const newEvents: SimEvent[] = [];

  const pushEvent: PushEvent = (kind, payload = {}, ctx = {}) => {
    eventSeq += 1;
    const text = narrateEvent(kind, enrichContext(ctx, world, payload), rng);
    newEvents.push({
      id: `${year}-${eventSeq}`,
      year,
      kind,
      title: text.title,
      body: text.body,
      payload,
    });
  };

  const cells = world.cells.map((cell) => growCell(cell, rng));
  const burgs = world.burgs.map((burg) => growBurg(burg, cells, rng));

  let states = world.states.map((state) =>
    updateStateEconomy(state, cells, burgs, rng, pushEvent),
  );

  const pressureResult = applyStatePressure(
    cells,
    states,
    burgs,
    rng,
    year,
    pushEvent,
  );
  const nextCells = pressureResult.cells;
  states = pressureResult.states;

  const plaguedCells = applyPlague(nextCells, states, rng, pushEvent);

  emitThresholdEvents(world, plaguedCells, burgs, states, rng, pushEvent);

  const events = trimEvents([...world.events, ...newEvents]);

  const next: World = {
    meta: { ...world.meta, year },
    cells: plaguedCells,
    burgs,
    states,
    cultures: world.cultures,
    events,
    mapSvg: world.mapSvg,
    routes: world.routes,
    cellRoutes: world.cellRoutes,
  };
  assertWorld(next);
  return next;
}

export function runYears(world: World, years: number, seed?: Seed): World {
  const rng = createRng(seed ?? world.meta.seed);
  let current = world;
  for (let i = 0; i < years; i += 1) {
    current = tick(current, rng);
  }
  return current;
}

function enrichContext(
  ctx: EventTextContext,
  world: World,
  payload: SimEvent["payload"],
): EventTextContext {
  const attackerId = asId(payload.attacker);
  const defenderId = asId(payload.defender);
  const fromId = asId(payload.from);
  const toId = asId(payload.to);
  const aId = asId(payload.a);
  const bId = asId(payload.b);

  const primaryId = attackerId ?? toId ?? aId ?? asId(payload.stateId);
  const secondaryId = defenderId ?? fromId ?? bId;

  const primary = primaryId != null ? world.states.find((s) => s.id === primaryId) : undefined;
  const secondary =
    secondaryId != null ? world.states.find((s) => s.id === secondaryId) : undefined;

  const capital = primary
    ? world.burgs.find((b) => b.id === primary.capitalBurgId)
    : undefined;
  const burg =
    capital ??
    (primary
      ? world.burgs.find((b) => b.stateId === primary.id)
      : undefined);
  const culture = cultureForBurg(world.cultures, world.cells, burg);

  return {
    stateName: ctx.stateName ?? primary?.name,
    otherStateName: ctx.otherStateName ?? secondary?.name,
    capitalName: ctx.capitalName ?? capital?.name,
    burgName: ctx.burgName ?? burg?.name,
    cultureName: ctx.cultureName ?? culture?.name,
    delta: ctx.delta ?? asNumber(payload.delta),
    cellId: ctx.cellId ?? asId(payload.cellId) ?? undefined,
    cellCount: ctx.cellCount ?? asNumber(payload.cells),
    prevPop: ctx.prevPop ?? asNumber(payload.prevPop),
    nextPop: ctx.nextPop ?? asNumber(payload.nextPop),
    flavour: ctx.flavour,
  };
}

function cultureForBurg(
  cultures: readonly Culture[],
  cells: readonly Cell[],
  burg: Burg | undefined,
): Culture | undefined {
  if (!burg) return undefined;
  const cell = cells.find((c) => c.id === burg.cellId);
  if (!cell || cell.cultureId <= 0) return undefined;
  return cultures.find((c) => c.id === cell.cultureId);
}

function asId(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.trunc(n);
}

function asNumber(value: unknown): number | undefined {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function growCell(cell: Cell, rng: Rng): Cell {
  if (cell.habitability <= 0 && cell.pop <= 0) return cell;
  const capacity = Math.max(0.1, cell.habitability / 20);
  const ratio = cell.pop / capacity;
  let rate = (cell.habitability / 100) * 0.03 - Math.max(0, ratio - 1) * 0.04;
  rate += (rng.next() - 0.5) * 0.025;
  rate = clamp(rate, MAX_DECLINE, MAX_GROWTH);
  const pop = Math.max(0, round4(cell.pop * (1 + rate)));
  return pop === cell.pop ? cell : { ...cell, pop };
}

function growBurg(burg: Burg, cells: readonly Cell[], rng: Rng): Burg {
  const cell = cells.find((c) => c.id === burg.cellId);
  const hab = cell?.habitability ?? 50;
  let rate = (hab / 100) * 0.025 + (rng.next() - 0.5) * 0.02;
  if (burg.population > hab) rate -= 0.02;
  rate = clamp(rate, MAX_DECLINE, MAX_GROWTH);
  const population = Math.max(0.05, round4(burg.population * (1 + rate)));
  const wealthDelta = (rng.next() - 0.45) * population * 2;
  const wealth = Math.max(0, round2(burg.wealth + wealthDelta));
  return { ...burg, population, wealth };
}

function updateStateEconomy(
  state: State,
  cells: readonly Cell[],
  burgs: readonly Burg[],
  rng: Rng,
  pushEvent: PushEvent,
): State {
  const rural = cells
    .filter((c) => c.stateId === state.id)
    .reduce((sum, c) => sum + c.pop, 0);
  const urban = burgs
    .filter((b) => b.stateId === state.id)
    .reduce((sum, b) => sum + b.population, 0);

  // Balanced around ~0 so boom/decline are rare, not yearly spam.
  const production = rural * 2.2 + urban * 5;
  const upkeep = (rural + urban) * 2.4 + state.expansionism * 4 + state.wealth * 0.02;
  const shock = (rng.next() - 0.5) * 18;
  const delta = production - upkeep + shock;
  const wealth = Math.max(0, round2(state.wealth + delta));

  const boomThreshold = Math.max(12, state.wealth * 0.1);
  const bustThreshold = -Math.max(12, state.wealth * 0.08);

  if (delta > boomThreshold && rng.chance(0.22)) {
    pushEvent(
      "boom",
      { stateId: state.id, delta: round2(delta) },
      { stateName: state.name, delta: round2(delta) },
    );
  } else if (delta < bustThreshold && rng.chance(0.28)) {
    pushEvent(
      "decline",
      { stateId: state.id, delta: round2(delta) },
      { stateName: state.name, delta: round2(delta) },
    );
  }

  return wealth === state.wealth ? state : { ...state, wealth };
}

function applyStatePressure(
  cells: readonly Cell[],
  states: readonly State[],
  burgs: readonly Burg[],
  rng: Rng,
  year: number,
  pushEvent: PushEvent,
): { cells: Cell[]; states: State[] } {
  if (states.length < 2) return { cells: [...cells], states: [...states] };

  // Wars are uncommon; most years nothing happens.
  if (!rng.chance(0.08)) {
    if (rng.chance(0.06)) {
      const a = states[rng.nextInt(states.length)]!;
      let b = states[rng.nextInt(states.length)]!;
      if (b.id === a.id) b = states[(states.indexOf(a) + 1) % states.length]!;
      pushEvent(
        "peace",
        { a: a.id, b: b.id },
        { stateName: a.name, otherStateName: b.name },
      );
    }
    return { cells: [...cells], states: [...states] };
  }

  const power = new Map<number, number>();
  for (const state of states) {
    const rural = cells
      .filter((c) => c.stateId === state.id)
      .reduce((sum, c) => sum + c.pop, 0);
    const urban = burgs
      .filter((b) => b.stateId === state.id)
      .reduce((sum, b) => sum + b.population, 0);
    // Noise so ranking isn't frozen forever.
    power.set(
      state.id,
      state.wealth * 0.04 + rural + urban * 2 + state.expansionism * 8 + rng.next() * 15,
    );
  }

  const attacker = states[rng.nextInt(states.length)]!;
  let defender = states[rng.nextInt(states.length)]!;
  if (defender.id === attacker.id) {
    defender = states[(states.indexOf(attacker) + 1) % states.length]!;
  }

  const gap = (power.get(attacker.id) ?? 0) - (power.get(defender.id) ?? 0);
  if (gap < 3 && !rng.chance(0.25)) {
    pushEvent(
      "info",
      { stateId: attacker.id, year },
      { stateName: attacker.name, flavour: "stand_down" },
    );
    return { cells: [...cells], states: [...states] };
  }

  const candidates = cells.filter(
    (c) => c.stateId === defender.id && c.burgId === 0 && c.pop > 0,
  );

  if (candidates.length === 0 || rng.chance(0.35)) {
    pushEvent(
      "war",
      { attacker: attacker.id, defender: defender.id },
      {
        stateName: attacker.name,
        otherStateName: defender.name,
        flavour: "raid",
      },
    );
    return {
      cells: [...cells],
      states: states.map((s) => {
        if (s.id === attacker.id) return { ...s, wealth: Math.max(0, s.wealth - 4) };
        if (s.id === defender.id) return { ...s, wealth: Math.max(0, s.wealth - 6) };
        return s;
      }),
    };
  }

  const target = candidates[rng.nextInt(candidates.length)]!;
  const nextCells = cells.map((c) =>
    c.id === target.id ? { ...c, stateId: attacker.id } : c,
  );

  pushEvent(
    "war",
    { attacker: attacker.id, defender: defender.id, cellId: target.id },
    {
      stateName: attacker.name,
      otherStateName: defender.name,
      cellId: target.id,
      flavour: "seize",
    },
  );
  if (rng.chance(0.5)) {
    pushEvent(
      "border_shift",
      { cellId: target.id, from: defender.id, to: attacker.id },
      {
        stateName: attacker.name,
        otherStateName: defender.name,
        cellId: target.id,
      },
    );
  }

  return {
    cells: nextCells,
    states: states.map((s) => {
      if (s.id === attacker.id) return { ...s, wealth: Math.max(0, s.wealth - 5) };
      if (s.id === defender.id) return { ...s, wealth: Math.max(0, s.wealth - 12) };
      return s;
    }),
  };
}

function applyPlague(
  cells: readonly Cell[],
  states: readonly State[],
  rng: Rng,
  pushEvent: PushEvent,
): Cell[] {
  if (states.length === 0 || !rng.chance(0.03)) return [...cells];
  const state = states[rng.nextInt(states.length)]!;
  const targets = cells.filter((c) => c.stateId === state.id && c.pop > 0);
  if (targets.length === 0) return [...cells];

  const hit = new Set(targets.map((c) => c.id));
  pushEvent(
    "plague",
    { stateId: state.id, cells: targets.length },
    { stateName: state.name, cellCount: targets.length },
  );

  return cells.map((c) => {
    if (!hit.has(c.id)) return c;
    const pop = Math.max(0, round4(c.pop * (0.55 + rng.next() * 0.25)));
    return pop === c.pop ? c : { ...c, pop };
  });
}

function emitThresholdEvents(
  previous: World,
  cells: readonly Cell[],
  burgs: readonly Burg[],
  states: readonly State[],
  rng: Rng,
  pushEvent: PushEvent,
): void {
  const prevPop = totalPop(previous.cells, previous.burgs);
  const nextPop = totalPop(cells, burgs);

  if (nextPop < prevPop * 0.95) {
    pushEvent(
      "famine",
      { prevPop: round2(prevPop), nextPop: round2(nextPop) },
      { prevPop: round2(prevPop), nextPop: round2(nextPop) },
    );
  } else if (nextPop > prevPop * 1.05 && rng.chance(0.2)) {
    pushEvent(
      "growth",
      { prevPop: round2(prevPop), nextPop: round2(nextPop) },
      { prevPop: round2(prevPop), nextPop: round2(nextPop) },
    );
  }

  if (rng.chance(0.1)) {
    const state = states[rng.nextInt(states.length)];
    if (!state) return;
    pushEvent("info", { stateId: state.id }, { stateName: state.name });
  }
}

function totalPop(cells: readonly Cell[], burgs: readonly Burg[]): number {
  const rural = cells.reduce((sum, c) => sum + c.pop, 0);
  const urban = burgs.reduce((sum, b) => sum + b.population, 0);
  return rural + urban;
}

function trimEvents(events: readonly SimEvent[]): SimEvent[] {
  if (events.length <= MAX_EVENTS) return [...events];
  return events.slice(events.length - MAX_EVENTS);
}

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function round4(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
