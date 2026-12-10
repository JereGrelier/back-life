import type { Burg, Cell, CellRoutes, Route, RoutePoint } from "./world.js";

export interface PathPoint {
  readonly x: number;
  readonly y: number;
  readonly cellId?: number;
}

/**
 * Shortest cell path along the FMG route graph (BFS).
 * Returns null if start===goal (empty path) handled by caller, or no connection.
 */
export function pathBetweenCells(
  startCellId: number,
  goalCellId: number,
  cellRoutes: CellRoutes,
  routes: readonly Route[],
): number[] | null {
  if (startCellId === goalCellId) return [startCellId];

  const adj = buildAdjacency(cellRoutes, routes);
  if (!adj.has(startCellId) || !adj.has(goalCellId)) return null;

  const queue = [startCellId];
  const prev = new Map<number, number | null>([[startCellId, null]]);

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur === goalCellId) break;
    for (const next of adj.get(cur) ?? []) {
      if (prev.has(next)) continue;
      prev.set(next, cur);
      queue.push(next);
    }
  }

  if (!prev.has(goalCellId)) return null;

  const path: number[] = [];
  let walk: number | null = goalCellId;
  while (walk != null) {
    path.push(walk);
    walk = prev.get(walk) ?? null;
  }
  path.reverse();
  return path;
}

/** Build a map polyline for a cell path; falls back to cell centres. */
export function polylineForCellPath(
  cellPath: readonly number[],
  routes: readonly Route[],
  cells: readonly Cell[],
): PathPoint[] {
  if (cellPath.length === 0) return [];
  const byId = new Map(cells.map((c) => [c.id, c]));
  const routeById = new Map(routes.map((r) => [r.id, r]));

  const out: PathPoint[] = [];
  const push = (p: PathPoint) => {
    const last = out[out.length - 1];
    if (last && last.x === p.x && last.y === p.y) return;
    out.push(p);
  };

  for (let i = 0; i < cellPath.length; i += 1) {
    const cellId = cellPath[i]!;
    const cell = byId.get(cellId);
    if (i === 0) {
      if (cell) push({ x: cell.x, y: cell.y, cellId });
      continue;
    }
    const prevId = cellPath[i - 1]!;
    const routeId = lookupRouteId(prevId, cellId, routes);
    const route = routeId != null ? routeById.get(routeId) : undefined;
    if (route) {
      const segment = extractRouteSegment(route.points, prevId, cellId);
      for (const pt of segment) push(pt);
    } else if (cell) {
      push({ x: cell.x, y: cell.y, cellId });
    }
  }

  return out;
}

/** Burg-to-burg itinerary polyline: routes when possible, else straight segment. */
export function polylineBetweenBurgs(
  from: Burg,
  to: Burg,
  cellRoutes: CellRoutes,
  routes: readonly Route[],
  cells: readonly Cell[],
): PathPoint[] {
  if (from.id === to.id) {
    return [{ x: from.x, y: from.y, cellId: from.cellId }];
  }

  const cellPath = pathBetweenCells(from.cellId, to.cellId, cellRoutes, routes);
  if (cellPath && cellPath.length > 0) {
    const poly = polylineForCellPath(cellPath, routes, cells);
    if (poly.length >= 2) {
      return [
        { x: from.x, y: from.y, cellId: from.cellId },
        ...poly.slice(1, -1),
        { x: to.x, y: to.y, cellId: to.cellId },
      ];
    }
  }

  return [
    { x: from.x, y: from.y, cellId: from.cellId },
    { x: to.x, y: to.y, cellId: to.cellId },
  ];
}

function buildAdjacency(
  cellRoutes: CellRoutes,
  routes: readonly Route[],
): Map<number, Set<number>> {
  const adj = new Map<number, Set<number>>();
  const link = (a: number, b: number) => {
    if (a === b) return;
    if (!adj.has(a)) adj.set(a, new Set());
    if (!adj.has(b)) adj.set(b, new Set());
    adj.get(a)!.add(b);
    adj.get(b)!.add(a);
  };

  for (const [cellKey, neighbors] of Object.entries(cellRoutes)) {
    const a = Number(cellKey);
    if (!Number.isFinite(a)) continue;
    for (const neighborKey of Object.keys(neighbors)) {
      const b = Number(neighborKey);
      if (Number.isFinite(b)) link(a, b);
    }
  }

  for (const route of routes) {
    for (let i = 1; i < route.points.length; i += 1) {
      link(route.points[i - 1]!.cellId, route.points[i]!.cellId);
    }
  }

  return adj;
}

function lookupRouteId(
  a: number,
  b: number,
  routes: readonly Route[],
): number | null {
  for (const route of routes) {
    const ia = route.points.findIndex((p) => p.cellId === a);
    const ib = route.points.findIndex((p) => p.cellId === b);
    if (ia >= 0 && ib >= 0 && Math.abs(ia - ib) === 1) return route.id;
  }
  // Allow non-adjacent if both on same route (take that route for geometry).
  for (const route of routes) {
    const ia = route.points.findIndex((p) => p.cellId === a);
    const ib = route.points.findIndex((p) => p.cellId === b);
    if (ia >= 0 && ib >= 0) return route.id;
  }
  return null;
}

function extractRouteSegment(
  points: readonly RoutePoint[],
  fromCell: number,
  toCell: number,
): PathPoint[] {
  const ia = points.findIndex((p) => p.cellId === fromCell);
  const ib = points.findIndex((p) => p.cellId === toCell);
  if (ia < 0 || ib < 0) return [];
  const lo = Math.min(ia, ib);
  const hi = Math.max(ia, ib);
  const slice = points.slice(lo, hi + 1).map((p) => ({
    x: p.x,
    y: p.y,
    cellId: p.cellId,
  }));
  return ia <= ib ? slice : slice.reverse();
}
