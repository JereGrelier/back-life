import type {
  Burg,
  ColdNpc,
  Person,
  SeasonIndex,
  SimEvent,
  State,
  World,
} from "@back-life/shared";
import {
  buildBurgInspect,
  eventsRelatedToBurg,
  type BurgInspectData,
} from "./inspect";

export type BurgBeatKind = "arrival" | "departure" | "macro";

export interface BurgBeat {
  readonly year: number;
  readonly season?: SeasonIndex;
  readonly kind: BurgBeatKind;
  readonly label: string;
  readonly eventId: string | null;
  readonly otherBurgId?: number;
}

export interface BurgChronicle {
  readonly burg: Burg;
  readonly state: State | null;
  readonly cultureName: string | null;
  readonly populationDisplay: string;
  readonly wealthDisplay: string;
  readonly habitabilityDisplay: string | null;
  readonly inspect: BurgInspectData;
  readonly events: readonly SimEvent[];
  readonly beats: readonly BurgBeat[];
  readonly stats: {
    readonly arrivalCount: number;
    readonly departureCount: number;
    readonly lifeCount: number;
    readonly macroCount: number;
  };
}

function asPositiveInt(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.trunc(n);
}

function sortChronicleEvents(a: SimEvent, b: SimEvent): number {
  return (
    a.year - b.year ||
    (a.season ?? 3) - (b.season ?? 3) ||
    a.id.localeCompare(b.id)
  );
}

/**
 * Journal + Fiche scope for a burg: related macro/life via burg/state,
 * plus life events of current hot residents (same merge as follow-burg).
 */
export function collectBurgScopedEvents(
  events: readonly SimEvent[],
  burg: Burg,
  agents: readonly Person[],
): readonly SimEvent[] {
  const burgEvents = eventsRelatedToBurg(events, burg, Number.POSITIVE_INFINITY);
  const residentIds = new Set(
    agents.filter((a) => a.burgId === burg.id).map((a) => a.id),
  );
  const lifeHere = events.filter(
    (e) =>
      e.kind === "life" &&
      (asPositiveInt(e.payload.burgId) === burg.id ||
        residentIds.has(asPositiveInt(e.payload.personId) ?? -1) ||
        residentIds.has(asPositiveInt(e.payload.otherId) ?? -1)),
  );
  const merged = new Map<string, SimEvent>();
  for (const e of [...burgEvents, ...lifeHere]) merged.set(e.id, e);
  return [...merged.values()].sort(sortChronicleEvents);
}

function burgName(world: World, burgId: number): string {
  return world.burgs.find((b) => b.id === burgId)?.name ?? `#${burgId}`;
}

function buildBeats(
  world: World,
  burg: Burg,
  events: readonly SimEvent[],
): readonly BurgBeat[] {
  const beats: BurgBeat[] = [];
  for (const event of events) {
    if (event.kind !== "life") continue;
    const flavour = event.payload.flavour;
    if (flavour !== "migrate" && flavour !== "flee") continue;
    const toId = asPositiveInt(event.payload.burgId);
    const fromId = asPositiveInt(event.payload.fromBurgId);
    if (toId === burg.id && fromId != null) {
      beats.push({
        year: event.year,
        season: event.season,
        kind: "arrival",
        label: `depuis ${burgName(world, fromId)}`,
        eventId: event.id,
        otherBurgId: fromId,
      });
    } else if (fromId === burg.id && toId != null) {
      beats.push({
        year: event.year,
        season: event.season,
        kind: "departure",
        label: `vers ${burgName(world, toId)}`,
        eventId: event.id,
        otherBurgId: toId,
      });
    }
  }
  return beats;
}

/** Observe-only: burg chronicle from journal + current residents. */
export function buildBurgChronicle(
  world: World,
  burgId: number,
  agents: readonly Person[] = [],
  roster: readonly ColdNpc[] = [],
): BurgChronicle | null {
  const inspect = buildBurgInspect(world, burgId, agents, roster);
  if (!inspect) return null;
  const { burg } = inspect;
  const events = collectBurgScopedEvents(world.events, burg, agents);
  const beats = buildBeats(world, burg, events);
  const lifeCount = events.filter((e) => e.kind === "life").length;
  return {
    burg,
    state: inspect.state,
    cultureName: inspect.cultureName,
    populationDisplay: inspect.populationDisplay,
    wealthDisplay: inspect.wealthDisplay,
    habitabilityDisplay: inspect.habitabilityDisplay,
    inspect,
    events,
    beats,
    stats: {
      arrivalCount: beats.filter((b) => b.kind === "arrival").length,
      departureCount: beats.filter((b) => b.kind === "departure").length,
      lifeCount,
      macroCount: events.length - lifeCount,
    },
  };
}
