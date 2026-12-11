import type { EventKind, SimEvent, World } from "@back-life/shared";
import { buildBurgVisuals, type BurgVisual } from "./burgGlyph";
import { resolveEventFocus } from "./eventFocus";

export type { BurgVisual } from "./burgGlyph";

export type FlashKind =
  | "war"
  | "border_shift"
  | "boom"
  | "decline"
  | "plague"
  | "famine"
  | "growth"
  | "peace"
  | "life";

/**
 * full = every owned cell (fallback map).
 * changes = this tick's conquests only (ephemeral).
 * drift = cells that differ from import/reset baseline (persistent sim deltas).
 * none = no ownership dots.
 */
export type OwnershipPaintMode = "full" | "changes" | "drift" | "none";

export interface OwnershipDot {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly stateId: number;
  readonly color: string;
}

export interface BurgDot {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly r: number;
  readonly color: string;
  readonly capital: boolean;
}

export interface EventFlash {
  readonly eventId: string;
  readonly x: number;
  readonly y: number;
  readonly kind: FlashKind;
}

/** Normalized population intensity for heatmap overlay (`t` in 0..1). */
export interface HeatDot {
  readonly id: number;
  readonly x: number;
  readonly y: number;
  readonly t: number;
}

export interface WorldDeltaMessage {
  readonly type: "back-life-world-delta";
  readonly year: number;
  readonly cellRadius: number;
  readonly ownership: readonly OwnershipDot[];
  readonly ownershipFull: boolean;
  readonly burgs: readonly BurgDot[];
  readonly flashes: readonly EventFlash[];
  readonly heat: readonly HeatDot[];
  /** Approach A+B: scale + silhouette tier for each burg. */
  readonly burgVisuals: readonly BurgVisual[];
}

export interface WorldDeltaState {
  readonly ownershipByCell: ReadonlyMap<number, number>;
  /** Snapshot at import / Reset — used by `drift` mode. */
  readonly baselineByCell: ReadonlyMap<number, number>;
  readonly lastEventCount: number;
  readonly lastYear: number;
}

export interface BuildWorldDeltaOptions {
  readonly ownershipMode?: OwnershipPaintMode;
  /** When false, skip burg overlay (FMG SVG already has burgIcons). Default true. */
  readonly includeBurgs?: boolean;
  /** When true, include absolute population heatmap dots. Default false. */
  readonly includeHeat?: boolean;
  /** When true, send burg scale + glyph tier visuals. Default false. */
  readonly includeBurgVisuals?: boolean;
}

const FLASH_KINDS = new Set<EventKind>([
  "war",
  "border_shift",
  "boom",
  "decline",
  "plague",
  "famine",
  "growth",
  "peace",
  "life",
]);

export function cellOverlayRadius(
  graphWidth: number,
  graphHeight: number,
  cellCount: number,
): number {
  return Math.max(
    6,
    (Math.min(graphWidth, graphHeight) / Math.sqrt(Math.max(1, cellCount))) * 0.7,
  );
}

export function burgOverlayRadius(population: number, capital: boolean): number {
  return capital ? 7 : 4 + Math.min(6, Math.sqrt(Math.max(0, population)));
}

/** Percentile of a non-descending sorted numeric array (`p` in 0..100). */
export function percentileSorted(sortedAsc: readonly number[], p: number): number {
  if (sortedAsc.length === 0) return 0;
  const rank = Math.ceil((Math.min(100, Math.max(0, p)) / 100) * sortedAsc.length);
  const idx = Math.min(sortedAsc.length - 1, Math.max(0, rank - 1));
  return sortedAsc[idx]!;
}

/** Yellow → orange → red fill for heatmap intensity. */
export function heatFill(t: number): string {
  const clamped = Math.min(1, Math.max(0, t));
  const hue = 55 * (1 - clamped);
  return `hsl(${hue} 90% 50%)`;
}

export function heatOpacity(t: number): number {
  const clamped = Math.min(1, Math.max(0, t));
  return 0.12 + clamped * 0.33;
}

/**
 * Absolute population heat at burg coordinates only.
 * Cell lattice x/y are synthetic and do not follow FMG coastlines — painting
 * rural `cell.pop` there falsely dots the ocean. Burgs carry real FMG x/y.
 * `t` = population / p95, clamped to 1.
 */
export function buildHeatLayer(world: World): HeatDot[] {
  const burgs = world.burgs.filter((b) => b.population > 0);
  const positive = burgs
    .map((b) => b.population)
    .sort((a, b) => a - b);
  const p95 = percentileSorted(positive, 95) || 1;

  return burgs.map((b) => ({
    id: b.id,
    x: b.x,
    y: b.y,
    t: Math.min(1, b.population / p95),
  }));
}

export function emptyWorldDeltaState(): WorldDeltaState {
  return {
    ownershipByCell: new Map(),
    baselineByCell: new Map(),
    lastEventCount: 0,
    lastYear: -1,
  };
}

export function buildWorldDelta(
  world: World,
  prev: WorldDeltaState,
  options: BuildWorldDeltaOptions = {},
): { message: WorldDeltaMessage; next: WorldDeltaState } {
  const ownershipMode = options.ownershipMode ?? "full";
  const includeBurgs = options.includeBurgs !== false;
  const includeHeat = options.includeHeat === true;
  const includeBurgVisuals = options.includeBurgVisuals === true;
  const stateColor = new Map(world.states.map((s) => [s.id, s.color]));
  const cellRadius = cellOverlayRadius(
    world.meta.graphWidth,
    world.meta.graphHeight,
    world.cells.length,
  );

  const nextOwnership = new Map<number, number>();
  const changed: OwnershipDot[] = [];
  const reset =
    prev.ownershipByCell.size === 0 || prev.lastYear > world.meta.year;

  for (const cell of world.cells) {
    if (cell.stateId <= 0) {
      if (prev.ownershipByCell.has(cell.id)) {
        changed.push({
          id: cell.id,
          x: cell.x,
          y: cell.y,
          stateId: 0,
          color: "transparent",
        });
      }
      continue;
    }
    nextOwnership.set(cell.id, cell.stateId);
    const prevState = prev.ownershipByCell.get(cell.id);
    if (!reset && prevState !== cell.stateId) {
      changed.push({
        id: cell.id,
        x: cell.x,
        y: cell.y,
        stateId: cell.stateId,
        color: stateColor.get(cell.stateId) ?? "#888",
      });
    }
  }

  let ownership: readonly OwnershipDot[];
  let ownershipFull: boolean;

  if (ownershipMode === "none") {
    ownershipFull = true;
    ownership = [];
  } else if (ownershipMode === "drift") {
    // Persistent dots only where sim ownership diverged from baseline.
    ownershipFull = true;
    if (reset) {
      ownership = [];
    } else {
      const drifted: OwnershipDot[] = [];
      for (const cell of world.cells) {
        const base = prev.baselineByCell.get(cell.id) ?? 0;
        if (cell.stateId === base) continue;
        if (cell.stateId <= 0) {
          drifted.push({
            id: cell.id,
            x: cell.x,
            y: cell.y,
            stateId: 0,
            color: "transparent",
          });
        } else {
          drifted.push({
            id: cell.id,
            x: cell.x,
            y: cell.y,
            stateId: cell.stateId,
            color: stateColor.get(cell.stateId) ?? "#888",
          });
        }
      }
      ownership = drifted;
    }
  } else if (ownershipMode === "changes") {
    ownershipFull = true;
    ownership = reset ? [] : changed;
  } else if (reset) {
    ownershipFull = true;
    ownership = world.cells
      .filter((c) => c.stateId > 0)
      .map((c) => ({
        id: c.id,
        x: c.x,
        y: c.y,
        stateId: c.stateId,
        color: stateColor.get(c.stateId) ?? "#888",
      }));
  } else {
    ownershipFull = false;
    ownership = changed;
  }

  const burgs: BurgDot[] = includeBurgs
    ? world.burgs.map((b) => ({
        id: b.id,
        x: b.x,
        y: b.y,
        r: burgOverlayRadius(b.population, b.capital),
        color: stateColor.get(b.stateId) ?? "#666",
        capital: b.capital,
      }))
    : [];

  const newEvents =
    world.meta.year !== prev.lastYear
      ? world.events.filter((e) => e.year === world.meta.year)
      : world.events.slice(prev.lastEventCount);

  const flashes = flashesFromEvents(newEvents, world);
  const heat = includeHeat ? buildHeatLayer(world) : [];
  const burgVisuals = includeBurgVisuals ? buildBurgVisuals(world) : [];

  const message: WorldDeltaMessage = {
    type: "back-life-world-delta",
    year: world.meta.year,
    cellRadius,
    ownership,
    ownershipFull,
    burgs,
    flashes,
    heat,
    burgVisuals,
  };

  return {
    message,
    next: {
      ownershipByCell: nextOwnership,
      baselineByCell: reset ? nextOwnership : prev.baselineByCell,
      lastEventCount: world.events.length,
      lastYear: world.meta.year,
    },
  };
}

function flashesFromEvents(
  events: readonly SimEvent[],
  world: World,
): EventFlash[] {
  const out: EventFlash[] = [];
  for (const event of events) {
    if (!FLASH_KINDS.has(event.kind)) continue;
    const point = resolveEventFocus(event, world, 0);
    if (!point) continue;
    out.push({
      eventId: event.id,
      x: point.x,
      y: point.y,
      kind: event.kind as FlashKind,
    });
  }
  return out;
}
