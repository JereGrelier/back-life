export type Seed = string;

export type EventKind =
  | "growth"
  | "decline"
  | "famine"
  | "plague"
  | "boom"
  | "border_shift"
  | "war"
  | "peace"
  | "info"
  | "life";

export type Agenda = "stay" | "migrate" | "court" | "work" | "flee";

export type RelationKind = "friend" | "rival" | "kin";

export type Job =
  | "farmer"
  | "smith"
  | "clerk"
  | "soldier"
  | "trader"
  | "laborer";

export const JOBS: readonly Job[] = [
  "farmer",
  "smith",
  "clerk",
  "soldier",
  "trader",
  "laborer",
] as const;

/** Soft cap on narrative inventory slots (O1). */
export const MAX_INVENTORY = 4;

/** Agent sub-ticks per macro year (O3). Macro sim stays annual. */
export const SEASONS_PER_YEAR = 4 as const;

export type SeasonIndex = 0 | 1 | 2 | 3;

export const SEASON_LABELS: readonly [string, string, string, string] = [
  "Printemps",
  "Été",
  "Automne",
  "Hiver",
];

export interface InventoryItem {
  readonly id: string;
  readonly label: string;
  readonly kind: string;
}

export interface Needs {
  readonly food: number;
  readonly safety: number;
  readonly belonging: number;
  readonly status: number;
}

export interface Relation {
  readonly otherId: number;
  readonly kind: RelationKind;
  readonly strength: number;
}

export interface Person {
  readonly id: number;
  readonly name: string;
  readonly burgId: number;
  readonly age: number;
  readonly cultureId: number;
  readonly needs: Needs;
  readonly agenda: Agenda;
  readonly ties: readonly Relation[];
  readonly job: Job;
  /** Personal coin — never writes burg/state wealth. */
  readonly purse: number;
  readonly inventory: readonly InventoryItem[];
}

/** Compact named NPC outside the hot sim set (O4). */
export interface ColdNpc {
  readonly id: number;
  readonly name: string;
  readonly burgId: number;
  readonly cultureId: number;
  readonly job: Job;
  readonly birthYear: number;
}

/** One control point on an FMG route (`[x, y, cellId]`). */
export interface RoutePoint {
  readonly x: number;
  readonly y: number;
  readonly cellId: number;
}

export interface Route {
  readonly id: number;
  readonly group: string;
  readonly points: readonly RoutePoint[];
  readonly name: string;
}

/** `cellRoutes[cellId][neighborCellId] = routeId` (FMG pack.cells.routes). */
export type CellRoutes = Readonly<Record<string, Readonly<Record<string, number>>>>;

export interface WorldMeta {
  readonly fmgVersion: string;
  readonly mapName: string;
  readonly graphWidth: number;
  readonly graphHeight: number;
  readonly populationRate: number;
  readonly year: number;
  readonly seed: Seed;
  readonly mapSeed: string;
}

export interface Culture {
  readonly id: number;
  readonly name: string;
  readonly color: string;
}

export interface Cell {
  readonly id: number;
  readonly biome: number;
  readonly biomeColor: string;
  readonly stateId: number;
  readonly burgId: number;
  readonly cultureId: number;
  readonly pop: number;
  readonly habitability: number;
  readonly x: number;
  readonly y: number;
}

export interface Burg {
  readonly id: number;
  readonly name: string;
  readonly cellId: number;
  readonly stateId: number;
  readonly x: number;
  readonly y: number;
  readonly population: number;
  readonly capital: boolean;
  readonly wealth: number;
  /** FMG port anchor / feature id > 0, or explicit flag. */
  readonly port: boolean;
  readonly walls: boolean;
  readonly citadel: boolean;
  readonly plaza: boolean;
  readonly temple: boolean;
  readonly shanty: boolean;
}

export interface State {
  readonly id: number;
  readonly name: string;
  readonly color: string;
  readonly capitalBurgId: number;
  readonly wealth: number;
  readonly expansionism: number;
}

export interface SimEvent {
  readonly id: string;
  readonly year: number;
  /** Present on `life` events from O3 onward (0=Printemps … 3=Hiver). */
  readonly season?: SeasonIndex;
  readonly kind: EventKind;
  readonly title: string;
  /** Procedural multi-sentence chronicle (templates, not LLM). */
  readonly body: string;
  readonly payload: Readonly<Record<string, number | string | boolean>>;
}

export interface World {
  readonly meta: WorldMeta;
  readonly cells: readonly Cell[];
  readonly burgs: readonly Burg[];
  readonly states: readonly State[];
  readonly cultures: readonly Culture[];
  readonly events: readonly SimEvent[];
  /** Serialized SVG from FMG `.map` line 5 (display only; null if absent). */
  readonly mapSvg: string | null;
  /** FMG road/trail/searoute polylines (empty if absent). */
  readonly routes: readonly Route[];
  /** Adjacency via routes; empty object if absent. */
  readonly cellRoutes: CellRoutes;
}

export function assertWorld(world: World): void {
  if (!Number.isFinite(world.meta.year) || world.meta.year < 0) {
    throw new Error(`Invalid world year: ${world.meta.year}`);
  }
  if (!Number.isFinite(world.meta.populationRate) || world.meta.populationRate <= 0) {
    throw new Error(`Invalid populationRate: ${world.meta.populationRate}`);
  }
  for (const cell of world.cells) {
    if (!Number.isFinite(cell.pop) || cell.pop < 0) {
      throw new Error(`Invalid cell pop at ${cell.id}: ${cell.pop}`);
    }
  }
  for (const burg of world.burgs) {
    if (!Number.isFinite(burg.population) || burg.population < 0) {
      throw new Error(`Invalid burg population at ${burg.id}: ${burg.population}`);
    }
    if (!Number.isFinite(burg.wealth)) {
      throw new Error(`Invalid burg wealth at ${burg.id}: ${burg.wealth}`);
    }
  }
  for (const state of world.states) {
    if (!Number.isFinite(state.wealth)) {
      throw new Error(`Invalid state wealth at ${state.id}: ${state.wealth}`);
    }
  }
}
