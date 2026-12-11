import { SEASON_LABELS, type SeasonIndex, type SimEvent } from "@back-life/shared";

function isSeasonIndex(value: unknown): value is SeasonIndex {
  return value === 0 || value === 1 || value === 2 || value === 3;
}

/** `An 12` or `An 12 · Printemps` when `event.season` is set (O3 life events). */
export function eventYearLabel(event: Pick<SimEvent, "year" | "season">): string {
  if (isSeasonIndex(event.season)) {
    return `An ${event.year} · ${SEASON_LABELS[event.season]}`;
  }
  return `An ${event.year}`;
}
