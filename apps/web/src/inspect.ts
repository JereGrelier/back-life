import type {
  Burg,
  ColdNpc,
  Job,
  Person,
  SimEvent,
  State,
  World,
} from "@back-life/shared";

export type InspectSelection =
  | { readonly kind: "burg"; readonly id: number }
  | { readonly kind: "state"; readonly id: number }
  | { readonly kind: "person"; readonly id: number };

export interface BurgResidentDisplay {
  readonly id: number;
  readonly name: string;
  readonly age: number;
  readonly agendaLabel: string;
}

export interface BurgInspectData {
  readonly kind: "burg";
  readonly burg: Burg;
  readonly state: State | null;
  readonly cultureName: string | null;
  readonly populationDisplay: string;
  readonly wealthDisplay: string;
  /** Host-cell habitability (FMG), or null if cell missing. */
  readonly habitabilityDisplay: string | null;
  /** Hot cohort members currently at this burg (not macro population). */
  readonly residents: readonly BurgResidentDisplay[];
  /** Cold roster count at this burg (O4). */
  readonly coldResidentCount: number;
  readonly events: readonly SimEvent[];
  /** FMG map seed — SettleMaker burg plan determinism. */
  readonly mapSeed: string;
  readonly populationRate: number;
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

export interface PersonInspectData {
  readonly kind: "person";
  readonly person: Person;
  readonly burg: Burg | null;
  readonly state: State | null;
  readonly agendaLabel: string;
  readonly jobLabel: string;
  readonly purseDisplay: string;
  readonly inventoryDisplay: readonly string[];
  readonly needsDisplay: readonly { readonly key: string; readonly value: string }[];
  readonly tiesDisplay: readonly {
    readonly otherId: number;
    readonly name: string;
    readonly kind: string;
    readonly strength: string;
  }[];
  readonly events: readonly SimEvent[];
}

export type InspectData = BurgInspectData | StateInspectData | PersonInspectData;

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

export function buildBurgInspect(
  world: World,
  burgId: number,
  agents: readonly Person[] = [],
  roster: readonly ColdNpc[] = [],
): BurgInspectData | null {
  const burg = world.burgs.find((b) => b.id === burgId);
  if (!burg) return null;
  const state = world.states.find((s) => s.id === burg.stateId) ?? null;
  const cell = world.cells.find((c) => c.id === burg.cellId);
  const culture =
    cell && cell.cultureId > 0
      ? (world.cultures.find((c) => c.id === cell.cultureId) ?? null)
      : null;
  const hotIds = new Set(agents.map((a) => a.id));
  return {
    kind: "burg",
    burg,
    state,
    cultureName: culture?.name ?? null,
    populationDisplay: formatPopulation(burg.population, world.meta.populationRate),
    wealthDisplay: `¤${Math.round(burg.wealth)}`,
    habitabilityDisplay:
      cell && Number.isFinite(cell.habitability) ? String(Math.round(cell.habitability)) : null,
    residents: agents
      .filter((a) => a.burgId === burg.id)
      .map((a) => ({
        id: a.id,
        name: a.name,
        age: a.age,
        agendaLabel: agendaLabel(a.agenda),
      })),
    coldResidentCount: roster.filter(
      (c) => c.burgId === burg.id && !hotIds.has(c.id),
    ).length,
    events: eventsRelatedToBurg(world.events, burg),
    mapSeed: world.meta.mapSeed || world.meta.seed,
    populationRate: world.meta.populationRate,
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

export function eventsRelatedToPerson(
  events: readonly SimEvent[],
  personId: number,
  limit = 8,
): readonly SimEvent[] {
  const out: SimEvent[] = [];
  for (let i = events.length - 1; i >= 0 && out.length < limit; i -= 1) {
    const event = events[i]!;
    if (eventTouchesPerson(event, personId)) out.push(event);
  }
  return out;
}

export function buildPersonInspect(
  world: World,
  person: Person,
  agents: readonly Person[],
): PersonInspectData {
  const burg = world.burgs.find((b) => b.id === person.burgId) ?? null;
  const state = burg ? (world.states.find((s) => s.id === burg.stateId) ?? null) : null;
  const byId = new Map(agents.map((a) => [a.id, a]));
  return {
    kind: "person",
    person,
    burg,
    state,
    agendaLabel: agendaLabel(person.agenda),
    jobLabel: jobLabel(person.job),
    purseDisplay: `¤${Math.round(person.purse)}`,
    inventoryDisplay: person.inventory.map((item) => item.label),
    needsDisplay: [
      { key: "Nourriture", value: pct(person.needs.food) },
      { key: "Sûreté", value: pct(person.needs.safety) },
      { key: "Appartenance", value: pct(person.needs.belonging) },
      { key: "Statut", value: pct(person.needs.status) },
    ],
    tiesDisplay: person.ties.map((tie) => ({
      otherId: tie.otherId,
      name: byId.get(tie.otherId)?.name ?? `#${tie.otherId}`,
      kind: tie.kind,
      strength: tie.strength.toFixed(2),
    })),
    events: eventsRelatedToPerson(world.events, person.id),
  };
}

export function buildInspect(
  world: World,
  selection: InspectSelection,
  agents: readonly Person[] = [],
  roster: readonly ColdNpc[] = [],
): InspectData | null {
  if (selection.kind === "burg") {
    return buildBurgInspect(world, selection.id, agents, roster);
  }
  if (selection.kind === "state") return buildStateInspect(world, selection.id);
  const person = agents.find((a) => a.id === selection.id);
  return person ? buildPersonInspect(world, person, agents) : null;
}

function agendaLabel(agenda: Person["agenda"]): string {
  switch (agenda) {
    case "migrate":
      return "Migrer";
    case "flee":
      return "Fuir";
    case "court":
      return "Relations";
    case "work":
      return "Travailler";
    default:
      return "Rester";
  }
}

export function jobLabel(job: Job): string {
  switch (job) {
    case "farmer":
      return "Fermier";
    case "smith":
      return "Forgeron";
    case "clerk":
      return "Clerc";
    case "soldier":
      return "Soldat";
    case "trader":
      return "Marchand";
    default:
      return "Manœuvre";
  }
}

function pct(v: number): string {
  return `${Math.round(clamp01(v) * 100)}%`;
}

function clamp01(v: number): number {
  if (v < 0) return 0;
  if (v > 1) return 1;
  return v;
}

function eventTouchesPerson(event: SimEvent, personId: number): boolean {
  const p = event.payload;
  return asPositiveInt(p.personId) === personId || asPositiveInt(p.otherId) === personId;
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
  if (asPositiveInt(p.fromBurgId) === burg.id) return true;
  return eventTouchesState(event, burg.stateId);
}

function asPositiveInt(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.trunc(n);
}
