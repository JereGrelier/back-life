import type { EventKind, Person, SimEvent, World } from "@back-life/shared";
import type { FollowTarget } from "./follow";
import {
  eventsRelatedToBurg,
  eventsRelatedToPerson,
  eventsRelatedToState,
  type InspectSelection,
} from "./inspect";

export type KindFilter = "all" | EventKind;

export interface FilterEventsOptions {
  readonly kind?: KindFilter;
  readonly selection?: InspectSelection | null;
  readonly world?: World | null;
  readonly follow?: FollowTarget;
  readonly agents?: readonly Person[];
}

/** Filter journal events by kind, follow target, and/or open inspect selection. */
export function filterEvents(
  events: readonly SimEvent[],
  options: FilterEventsOptions = {},
): readonly SimEvent[] {
  const kind = options.kind ?? "all";
  let scoped: readonly SimEvent[] = events;

  const follow = options.follow;
  const world = options.world;
  const agents = options.agents ?? [];
  if (follow && world) {
    if (follow.kind === "person") {
      scoped = eventsRelatedToPerson(events, follow.id, Number.POSITIVE_INFINITY);
    } else {
      const burg = world.burgs.find((b) => b.id === follow.id);
      if (burg) {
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
        scoped = [...merged.values()].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
      } else {
        scoped = [];
      }
    }
  } else {
    const selection = options.selection;
    if (selection && world) {
      if (selection.kind === "burg") {
        const burg = world.burgs.find((b) => b.id === selection.id);
        scoped = burg ? eventsRelatedToBurg(events, burg, Number.POSITIVE_INFINITY) : [];
      } else if (selection.kind === "person") {
        scoped = eventsRelatedToPerson(events, selection.id, Number.POSITIVE_INFINITY);
      } else {
        scoped = eventsRelatedToState(events, selection.id, Number.POSITIVE_INFINITY);
      }
    }
  }

  if (kind === "all") return scoped;
  return scoped.filter((e) => e.kind === kind);
}

export const JOURNAL_KIND_FILTERS: readonly KindFilter[] = [
  "all",
  "life",
  "war",
  "peace",
  "boom",
  "decline",
  "famine",
  "growth",
  "border_shift",
  "info",
  "plague",
];

export const KIND_FILTER_LABELS: Record<KindFilter, string> = {
  all: "Tous",
  life: "Vies",
  war: "Guerre",
  peace: "Paix",
  boom: "Prospérité",
  decline: "Déclin",
  famine: "Famine",
  growth: "Croissance",
  border_shift: "Frontières",
  info: "Divers",
  plague: "Peste",
};

function asPositiveInt(value: unknown): number | null {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.trunc(n);
}

export function kindFilterLabel(kind: KindFilter): string {
  return KIND_FILTER_LABELS[kind] ?? kind;
}
