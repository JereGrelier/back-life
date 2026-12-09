import type { EventKind, SimEvent, World } from "@back-life/shared";
import { resolveEventFocus } from "./eventFocus";

export type FlashKind = "war" | "border_shift" | "boom" | "decline";

/** full = paint every owned cell (fallback map). changes = conquest diffs only (FMG overlay). */
export type OwnershipPaintMode = "full" | "changes";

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
  readonly x: number;
  readonly y: number;
  readonly kind: FlashKind;
}

export interface WorldDeltaMessage {
  readonly type: "back-life-world-delta";
  readonly year: number;
  readonly cellRadius: number;
  readonly ownership: readonly OwnershipDot[];
  readonly ownershipFull: boolean;
  readonly burgs: readonly BurgDot[];
  readonly flashes: readonly EventFlash[];
}

export interface WorldDeltaState {
  readonly ownershipByCell: ReadonlyMap<number, number>;
  readonly lastEventCount: number;
  readonly lastYear: number;
}

export interface BuildWorldDeltaOptions {
  readonly ownershipMode?: OwnershipPaintMode;
}

const FLASH_KINDS = new Set<EventKind>([
  "war",
  "border_shift",
  "boom",
  "decline",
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

export function emptyWorldDeltaState(): WorldDeltaState {
  return {
    ownershipByCell: new Map(),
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

  if (ownershipMode === "changes") {
    // FMG SVG already draws states — only this tick's conquests (replace, no lattice).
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

  const burgs: BurgDot[] = world.burgs.map((b) => ({
    id: b.id,
    x: b.x,
    y: b.y,
    r: burgOverlayRadius(b.population, b.capital),
    color: stateColor.get(b.stateId) ?? "#666",
    capital: b.capital,
  }));

  const newEvents =
    world.meta.year !== prev.lastYear
      ? world.events.filter((e) => e.year === world.meta.year)
      : world.events.slice(prev.lastEventCount);

  const flashes = flashesFromEvents(newEvents, world);

  const message: WorldDeltaMessage = {
    type: "back-life-world-delta",
    year: world.meta.year,
    cellRadius,
    ownership,
    ownershipFull,
    burgs,
    flashes,
  };

  return {
    message,
    next: {
      ownershipByCell: nextOwnership,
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
      x: point.x,
      y: point.y,
      kind: event.kind as FlashKind,
    });
  }
  return out;
}
