import type { CellRoutes, Route, RoutePoint } from "@back-life/shared";

const ROUTE_GROUPS = new Set(["roads", "trails", "searoutes"]);

export interface ParsedRoutes {
  readonly routes: readonly Route[];
  readonly cellRoutes: CellRoutes;
}

/** Soft-extract FMG pack.routes + pack.cells.routes from .map records. */
export function parseRoutesFromLines(lines: readonly string[]): ParsedRoutes {
  let routes: Route[] = [];
  let cellRoutes: CellRoutes = {};
  let cellRouteSize = 0;

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || (trimmed[0] !== "{" && trimmed[0] !== "[")) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      continue;
    }

    if (looksLikeRoutesArray(parsed)) {
      const next = normalizeRoutes(parsed as unknown[]);
      // Prefer pack.routes (roads/trails/searoutes) over longer non-route point arrays.
      if (routeScore(next) > routeScore(routes)) {
        routes = next;
      }
      continue;
    }

    if (looksLikeCellRoutes(parsed)) {
      const next = normalizeCellRoutes(parsed as Record<string, unknown>);
      const size = Object.keys(next).length;
      // Later false positives (style maps, etc.) must not wipe a good graph.
      if (size > cellRouteSize) {
        cellRoutes = next;
        cellRouteSize = size;
      }
    }
  }

  return { routes, cellRoutes };
}

function looksLikeRoutesArray(value: unknown): boolean {
  if (!Array.isArray(value) || value.length === 0) return false;
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as { i?: unknown; points?: unknown; group?: unknown };
    if (typeof obj.i !== "number" || !Array.isArray(obj.points) || obj.points.length === 0) {
      continue;
    }
    // Require an FMG route group — excludes glaciers / other point polylines.
    if (typeof obj.group === "string" && ROUTE_GROUPS.has(obj.group)) {
      return true;
    }
  }
  return false;
}

function routeScore(routes: readonly Route[]): number {
  const grouped = routes.filter((r) => ROUTE_GROUPS.has(r.group)).length;
  return grouped * 1_000_000 + routes.length;
}

function looksLikeCellRoutes(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length < 2) return false;

  let checked = 0;
  for (const [cellKey, neighbors] of entries) {
    if (!/^\d+$/.test(cellKey)) return false;
    if (!neighbors || typeof neighbors !== "object" || Array.isArray(neighbors)) {
      return false;
    }
    const neighborEntries = Object.entries(neighbors as Record<string, unknown>);
    if (neighborEntries.length === 0) continue;
    for (const [nKey, routeId] of neighborEntries) {
      if (!/^\d+$/.test(nKey)) return false;
      if (typeof routeId !== "number" || !Number.isFinite(routeId)) return false;
    }
    checked += 1;
    if (checked >= 2) return true;
  }
  return false;
}

function normalizeRoutes(raw: unknown[]): Route[] {
  const out: Route[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as {
      i?: number;
      group?: string;
      name?: string;
      points?: unknown[];
    };
    if (typeof obj.i !== "number") continue;
    const group =
      typeof obj.group === "string" && obj.group ? obj.group : "roads";
    // Skip non-route point arrays (glaciers, etc.) when group is explicit and alien.
    if (obj.group != null && !ROUTE_GROUPS.has(group)) continue;
    const points = normalizePoints(obj.points ?? []);
    if (points.length === 0) continue;
    out.push({
      id: obj.i,
      group,
      name: typeof obj.name === "string" ? obj.name : "",
      points,
    });
  }
  return out;
}

function normalizePoints(raw: unknown[]): RoutePoint[] {
  const out: RoutePoint[] = [];
  for (const entry of raw) {
    if (!Array.isArray(entry) || entry.length < 2) continue;
    const x = Number(entry[0]);
    const y = Number(entry[1]);
    const cellId = Number(entry[2] ?? 0);
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    out.push({
      x,
      y,
      cellId: Number.isFinite(cellId) ? Math.trunc(cellId) : 0,
    });
  }
  return out;
}

function normalizeCellRoutes(raw: Record<string, unknown>): CellRoutes {
  const out: Record<string, Record<string, number>> = {};
  for (const [cellKey, neighbors] of Object.entries(raw)) {
    if (!neighbors || typeof neighbors !== "object" || Array.isArray(neighbors)) {
      continue;
    }
    const map: Record<string, number> = {};
    for (const [nKey, routeId] of Object.entries(neighbors as Record<string, unknown>)) {
      const id = Number(routeId);
      if (Number.isFinite(id)) map[nKey] = id;
    }
    if (Object.keys(map).length > 0) out[cellKey] = map;
  }
  return out;
}
