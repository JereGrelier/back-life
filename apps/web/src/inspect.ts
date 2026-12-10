import type { Burg, SimEvent, State, World } from "@back-life/shared";

export type InspectSelection =
  | { readonly kind: "burg"; readonly id: number }
  | { readonly kind: "state"; readonly id: number };

export interface BurgInspectData {
  readonly kind: "burg";
  readonly burg: Burg;
  readonly state: State | null;
  readonly cultureName: string | null;
  readonly populationDisplay: string;
  readonly wealthDisplay: string;
  readonly events: readonly SimEvent[];
}

export interface StateInspectData {
  readonly kind: "state";
  readonly state: State;
  readonly capitalName: string | null;
  readonly burgCount: number;
  readonly urbanPopulationDisplay: string;
  readonly ruralPopulationDisplay: string;
  readonly wealthDisplay: string;
  readonly expansionismDisplay: string;
  readonly events: readonly SimEvent[];
}

export type InspectData = BurgInspectData | StateInspectData;

/** Human-readable population (FMG units × populationRate). */
export function formatPopulation(units: number, populationRate: number): string {
  const n = Math.round(Math.max(0, units) * Math.max(0, populationRate));
  if (n <= 0) return "0";
  return n.toLocaleString("fr-FR");
}

export function findNearestBurg(
  world: World,
  x: number,
  y: number,
  maxDist: number,
): Burg | null {
  let best: Burg | null = null;
  let bestD2 = maxDist * maxDist;
  for (const burg of world.burgs) {
    const dx = burg.x - x;
    const dy = burg.y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 <= bestD2) {
      bestD2 = d2;
      best = burg;
    }
  }
  return best;
}

export function eventsRelatedToState(
  events: readonly SimEvent[],
  stateId: number,
  limit = 8,
): readonly SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = events.length - 1; i >= 0 && out.length < limit; i -= 1) {
    const event = events[i]!;
    if (eventTouchesState(event, stateId)) out.push(event);
  }
  return out;
}

export function eventsRelatedToBurg(
  events: readonly SimEvent[],
  burg: Burg,
  limit = 8,
): readonly SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = events.length - 1; i >= 0 && out.length < limit; i -= 1) {
    const event = events[i]!;
    if (eventTouchesBurg(event, burg)) out.push(event);
  }
  return out;
}

export function buildBurgInspect(world: World, burgId: number): BurgInspectData | null {
  const burg = world.burgs.find((b) => b.id === burgId);
  if (!burg) return null;
  const state = world.states.find((s) => s.id === burg.stateId) ?? null;
  const cell = world.cells.find((c) => c.id === burg.cellId);
  const culture =
    cell && cell.cultureId > 0
      ? (world.cultures.find((c) => c.id === cell.cultureId) ?? null)
      : null;
  return {
    kind: "burg",
    burg,
    state,
    cultureName: culture?.name ?? null,
    populationDisplay: formatPopulation(burg.population, world.meta.populationRate),
    wealthDisplay: `¤${Math.round(burg.wealth)}`,
    events: eventsRelatedToBurg(world.events, burg),
  };
}

export function buildStateInspect(world: World, stateId: number): StateInspectData | null {
  const state = world.states.find((s) => s.id === stateId);
  if (!state) return null;

  const burgs = world.burgs.filter((b) => b.stateId === stateId);
  const urban = burgs.reduce((sum, b) => sum + b.population, 0);
  const rural = world.cells
    .filter((c) => c.stateId === stateId)
    .reduce((sum, c) => sum + c.pop, 0);
  const capital = world.burgs.find((b) => b.id === state.capitalBurgId) ?? null;

  return {
    kind: "state",
    state,
    capitalName: capital?.name ?? null,
    burgCount: burgs.length,
    urbanPopulationDisplay: formatPopulation(urban, world.meta.populationRate),
    ruralPopulationDisplay: formatPopulation(rural, world.meta.populationRate),
    wealthDisplay: `¤${Math.round(state.wealth)}`,
    expansionismDisplay: String(Math.round(state.expansionism * 10) / 10),
    events: eventsRelatedToState(world.events, stateId),
  };
}

export function buildInspect(world: World, selection: InspectSelection): InspectData | null {
  return selection.kind === "burg"
    ? buildBurgInspect(world, selection.id)
    : buildStateInspect(world, selection.id);
}

function eventTouchesState(event: SimEvent, stateId: number): boolean {
  const p = event.payload;
  const stateIds = [p.stateId, p.attacker, p.defender, p.a, p.b, p.from, p.to]
    .map(asPositiveInt)
    .filter((id): id is number => id !== null);
  return stateIds.includes(stateId);
}

function eventTouchesBurg(event: SimEvent, burg: Burg): boolean {
  const p = event.payload;
  if (asPositiveInt(p.burgId) === burg.id) return true;
  return eventTouchesState(event, burg.stateId);
}

function asPositiveInt(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.trunc(n);
}
