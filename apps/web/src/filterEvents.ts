import type { EventKind, Person, SimEvent, World } from "@back-life/shared";
import { collectBurgScopedEvents } from "./burgChronicle";
import { isFollowing, type FollowState } from "./follow";
import {
  eventsRelatedToPerson,
  eventsRelatedToState,
  type InspectSelection,
} from "./inspect";

export type KindFilter = "all" | EventKind;

export interface FilterEventsOptions {
  readonly kind?: KindFilter;
  readonly selection?: InspectSelection | null;
  readonly world?: World | null;
  readonly follow?: FollowState;
  readonly agents?: readonly Person[];
}

function mergeById(chunks: readonly (readonly SimEvent[])[]): readonly SimEvent[] {
  const map = new Map<string, SimEvent>();
  for (const chunk of chunks) {
    for (const event of chunk) {
      map.set(event.id, event);
    }
  }
  return [...map.values()].sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year;
    return a.id.localeCompare(b.id);
  });
}

/** Filter journal events by kind, follow set, and/or open inspect selection. */
export function filterEvents(
  events: readonly SimEvent[],
  options: FilterEventsOptions = {},
): readonly SimEvent[] {
  const kind = options.kind ?? "all";
  let scoped: readonly SimEvent[] = events;

  const follow = options.follow;
  const world = options.world;
  const agents = options.agents ?? [];
  if (follow && world && isFollowing(follow)) {
    const chunks: (readonly SimEvent[])[] = [];
    for (const personId of follow.personIds) {
      chunks.push(
        eventsRelatedToPerson(events, personId, Number.POSITIVE_INFINITY),
      );
    }
    if (follow.burgId != null) {
      const burg = world.burgs.find((b) => b.id === follow.burgId);
      if (burg) chunks.push(collectBurgScopedEvents(events, burg, agents));
    }
    // Cross-scope: also include state macros for followed persons' states.
    if (follow.personIds.length > 0) {
      const stateIds = new Set<number>();
      for (const personId of follow.personIds) {
        const person =
          agents.find((a) => a.id === personId) ?? null;
        const burgId = person?.burgId;
        const burg =
          burgId != null ? world.burgs.find((b) => b.id === burgId) : undefined;
        if (burg && burg.stateId > 0) stateIds.add(burg.stateId);
      }
      for (const stateId of stateIds) {
        chunks.push(
          eventsRelatedToState(events, stateId, Number.POSITIVE_INFINITY),
        );
      }
    }
    scoped = mergeById(chunks);
  } else {
    const selection = options.selection;
    if (selection && world) {
      if (selection.kind === "burg") {
        const burg = world.burgs.find((b) => b.id === selection.id);
        scoped = burg ? collectBurgScopedEvents(events, burg, agents) : [];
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

export function kindFilterLabel(kind: KindFilter): string {
  return KIND_FILTER_LABELS[kind] ?? kind;
}
