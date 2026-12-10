import type { CellRoutes, Route, RoutePoint } from "@back-life/shared";

export interface ParsedRoutes {
  readonly routes: readonly Route[];
  readonly cellRoutes: CellRoutes;
}

/** Soft-extract FMG pack.routes + pack.cells.routes from .map records. */
export function parseRoutesFromLines(lines: readonly string[]): ParsedRoutes {
  let routes: Route[] = [];
  let cellRoutes: CellRoutes = {};

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || (trimmed[0] !== "{" && trimmed[0] !== "[")) continue;
    let parsed: unknown;
    try {
      parsed = JSON.parse(trimmed);
    } catch {
      continue;
    }
    if (looksLikeRoutesArray(parsed) && (parsed as unknown[]).length >= routes.length) {
      routes = normalizeRoutes(parsed as unknown[]);
    } else if (looksLikeCellRoutes(parsed)) {
      cellRoutes = normalizeCellRoutes(parsed as Record<string, unknown>);
    }
  }

  return { routes, cellRoutes };
}

function looksLikeRoutesArray(value: unknown): boolean {
  if (!Array.isArray(value) || value.length === 0) return false;
  let hits = 0;
  for (const entry of value) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as { i?: unknown; points?: unknown };
    if (typeof obj.i === "number" && Array.isArray(obj.points)) hits += 1;
    if (hits >= 1) return true;
  }
  return false;
}

function looksLikeCellRoutes(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const entries = Object.entries(value as Record<string, unknown>);
  if (entries.length === 0) return false;
  let checked = 0;
  for (const [, neighbors] of entries) {
    if (!neighbors || typeof neighbors !== "object" || Array.isArray(neighbors)) {
      return false;
    }
    checked += 1;
    if (checked >= 2) return true;
    const vals = Object.values(neighbors as Record<string, unknown>);
    if (vals.length > 0 && vals.every((v) => typeof v === "number")) return true;
  }
  return checked > 0;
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
    const points = normalizePoints(obj.points ?? []);
    if (points.length === 0) continue;
    out.push({
      id: obj.i,
      group: typeof obj.group === "string" && obj.group ? obj.group : "roads",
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
