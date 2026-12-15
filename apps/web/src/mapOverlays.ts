import type { Person, Route, World } from "@back-life/shared";
import type { FollowState } from "./follow";

/** Aggregated hot agents at a burg (map pin). */
export interface CohortPin {
  readonly burgId: number;
  readonly x: number;
  readonly y: number;
  readonly count: number;
  readonly followed: boolean;
}

/** Port / fort markers (zoom-gated on the map). */
export interface BurgBadge {
  readonly burgId: number;
  readonly x: number;
  readonly y: number;
  readonly port: boolean;
  readonly fort: boolean;
}

/** Cell seized this year (war / border_shift). */
export interface FrontierDot {
  readonly cellId: number;
  readonly x: number;
  readonly y: number;
}

export interface RoutePolyline {
  readonly id: number;
  readonly group: string;
  readonly points: readonly { readonly x: number; readonly y: number }[];
}

/** One pin per burg that hosts hot agents and/or is the follow target. */
export function buildCohortPins(
  world: World,
  agents: readonly Person[],
  follow: FollowState,
): CohortPin[] {
  const counts = new Map<number, number>();
  for (const agent of agents) {
    counts.set(agent.burgId, (counts.get(agent.burgId) ?? 0) + 1);
  }

  const followedBurgIds = new Set<number>();
  if (follow.burgId != null) followedBurgIds.add(follow.burgId);
  for (const personId of follow.personIds) {
    const burgId = agents.find((a) => a.id === personId)?.burgId;
    if (burgId != null) followedBurgIds.add(burgId);
  }

  const burgIds = new Set(counts.keys());
  for (const id of followedBurgIds) burgIds.add(id);

  const pins: CohortPin[] = [];
  for (const burgId of burgIds) {
    const burg = world.burgs.find((b) => b.id === burgId);
    if (!burg) continue;
    pins.push({
      burgId,
      x: burg.x,
      y: burg.y,
      count: counts.get(burgId) ?? 0,
      followed: followedBurgIds.has(burgId),
    });
  }
  return pins;
}

/** Badges for burgs with port and/or fortifications. */
export function buildBurgBadges(world: World): BurgBadge[] {
  return world.burgs
    .filter((b) => b.port || b.walls || b.citadel)
    .map((b) => ({
      burgId: b.id,
      x: b.x,
      y: b.y,
      port: b.port,
      fort: b.walls || b.citadel,
    }));
}

/** Cells referenced by this year's war / border_shift events. */
export function buildFrontierDots(world: World): FrontierDot[] {
  const year = world.meta.year;
  const cellIds = new Set<number>();
  for (const event of world.events) {
    if (event.year !== year) continue;
    if (event.kind !== "war" && event.kind !== "border_shift") continue;
    const raw = event.payload.cellId;
    const id = typeof raw === "number" ? raw : Number(raw);
    if (Number.isFinite(id) && id > 0) cellIds.add(Math.trunc(id));
  }

  const out: FrontierDot[] = [];
  for (const cellId of cellIds) {
    const cell = world.cells.find((c) => c.id === cellId);
    if (!cell) continue;
    out.push({ cellId, x: cell.x, y: cell.y });
  }
  return out;
}

/** FMG route polylines for the routes overlay. */
export function buildRoutePolylines(world: World): RoutePolyline[] {
  return world.routes.map((route: Route) => ({
    id: route.id,
    group: route.group,
    points: route.points.map((p) => ({ x: p.x, y: p.y })),
  }));
}
