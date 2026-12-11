import {
  polylineBetweenBurgs,
  type PathPoint,
  type Person,
  type SimEvent,
  type World,
} from "@back-life/shared";

export interface LifeStop {
  readonly year: number;
  readonly burgId: number;
  readonly burgName: string;
  readonly kind: "start" | "migrate" | "flee" | "present";
  readonly eventId: string | null;
}

export interface LifeTieView {
  readonly otherId: number;
  readonly name: string;
  readonly kind: string;
  readonly strength: string;
}

export interface LifeChronicle {
  readonly person: Person;
  readonly cultureName: string | null;
  readonly ties: readonly LifeTieView[];
  readonly events: readonly SimEvent[];
  readonly stops: readonly LifeStop[];
  readonly path: readonly PathPoint[];
  readonly usedRoutes: boolean;
}

/** Observe-only: rebuild one life from journal + current person state. */
export function buildLifeChronicle(
  world: World,
  person: Person,
  agents: readonly Person[] = [],
): LifeChronicle {
  const byId = new Map(agents.map((a) => [a.id, a]));
  const culture =
    person.cultureId > 0
      ? (world.cultures.find((c) => c.id === person.cultureId) ?? null)
      : null;
  const ties: LifeTieView[] = person.ties.map((tie) => ({
    otherId: tie.otherId,
    name: byId.get(tie.otherId)?.name ?? `#${tie.otherId}`,
    kind: tie.kind,
    strength: tie.strength.toFixed(2),
  }));

  const events = world.events
    .filter(
      (e) =>
        e.kind === "life" &&
        (e.payload.personId === person.id || e.payload.otherId === person.id),
    )
    .slice()
    .sort(
      (a, b) =>
        a.year - b.year ||
        (a.season ?? 3) - (b.season ?? 3) ||
        a.id.localeCompare(b.id),
    );

  const stops: LifeStop[] = [];
  const moveEvents = events.filter(
    (e) =>
      e.payload.personId === person.id &&
      (e.payload.flavour === "migrate" || e.payload.flavour === "flee") &&
      typeof e.payload.fromBurgId === "number" &&
      typeof e.payload.burgId === "number",
  );

  if (moveEvents.length === 0) {
    const burg = world.burgs.find((b) => b.id === person.burgId);
    stops.push({
      year: world.meta.year,
      burgId: person.burgId,
      burgName: burg?.name ?? `#${person.burgId}`,
      kind: "present",
      eventId: null,
    });
  } else {
    const first = moveEvents[0]!;
    const fromId = Number(first.payload.fromBurgId);
    const fromBurg = world.burgs.find((b) => b.id === fromId);
    stops.push({
      year: first.year,
      burgId: fromId,
      burgName: fromBurg?.name ?? `#${fromId}`,
      kind: "start",
      eventId: null,
    });
    for (const event of moveEvents) {
      const toId = Number(event.payload.burgId);
      const toBurg = world.burgs.find((b) => b.id === toId);
      const flavour = event.payload.flavour === "flee" ? "flee" : "migrate";
      stops.push({
        year: event.year,
        burgId: toId,
        burgName: toBurg?.name ?? `#${toId}`,
        kind: flavour,
        eventId: event.id,
      });
    }
    if (stops[stops.length - 1]?.burgId !== person.burgId) {
      const burg = world.burgs.find((b) => b.id === person.burgId);
      stops.push({
        year: world.meta.year,
        burgId: person.burgId,
        burgName: burg?.name ?? `#${person.burgId}`,
        kind: "present",
        eventId: null,
      });
    }
  }

  const path: PathPoint[] = [];
  let usedRoutes = false;
  for (let i = 1; i < stops.length; i += 1) {
    const from = world.burgs.find((b) => b.id === stops[i - 1]!.burgId);
    const to = world.burgs.find((b) => b.id === stops[i]!.burgId);
    if (!from || !to) continue;
    const segment = polylineBetweenBurgs(
      from,
      to,
      world.cellRoutes,
      world.routes,
      world.cells,
    );
    if (world.routes.length > 0 && segment.length > 2) usedRoutes = true;
    if (path.length === 0) {
      path.push(...segment);
    } else {
      path.push(...segment.slice(1));
    }
  }

  if (path.length === 0) {
    const burg = world.burgs.find((b) => b.id === person.burgId);
    if (burg) path.push({ x: burg.x, y: burg.y, cellId: burg.cellId });
  }

  return {
    person,
    cultureName: culture?.name ?? null,
    ties,
    events,
    stops,
    path,
    usedRoutes,
  };
}
