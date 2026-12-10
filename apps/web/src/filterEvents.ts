import type { EventKind, SimEvent, World } from "@back-life/shared";
import {
  eventsRelatedToBurg,
  eventsRelatedToState,
  type InspectSelection,
} from "./inspect";

export type KindFilter = "all" | EventKind;

export interface FilterEventsOptions {
  readonly kind?: KindFilter;
  readonly selection?: InspectSelection | null;
  readonly world?: World | null;
}

/** Filter journal events by kind and/or open inspect selection. */
export function filterEvents(
  events: readonly SimEvent[],
  options: FilterEventsOptions = {},
): readonly SimEvent[] {
  const kind = options.kind ?? "all";
  let scoped: readonly SimEvent[] = events;

  const selection = options.selection;
  const world = options.world;
  if (selection && world) {
    if (selection.kind === "burg") {
      const burg = world.burgs.find((b) => b.id === selection.id);
      scoped = burg ? eventsRelatedToBurg(events, burg, Number.POSITIVE_INFINITY) : [];
    } else {
      scoped = eventsRelatedToState(events, selection.id, Number.POSITIVE_INFINITY);
    }
  }

  if (kind === "all") return scoped;
  return scoped.filter((e) => e.kind === kind);
}

export const JOURNAL_KIND_FILTERS: readonly KindFilter[] = [
  "all",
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
