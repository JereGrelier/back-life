import type { Burg, Cell, Culture, Seed, State, World } from "@back-life/shared";
import { normalizeFmgSvgForHtml } from "./normalizeSvg.js";
import { parseRoutesFromLines } from "./parseRoutes.js";

const MIN_LINES = 26;

const DEFAULT_BIOME_COLORS: Record<number, string> = {
  0: "#466eab",
  1: "#fbe79f",
  2: "#b5b887",
  3: "#d1e0e5",
  4: "#c8d68f",
  5: "#b6d95d",
  6: "#83bf70",
  7: "#97a07a",
  8: "#a8ae95",
  9: "#7a8b6e",
  10: "#7ab4c4",
  11: "#409abf",
};

export class MapParseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MapParseError";
  }
}

export interface ParseMapOptions {
  readonly seed?: Seed;
}

interface FmgStateRaw {
  i?: number;
  name?: string;
  color?: string;
  capital?: number;
  expansionism?: number;
  removed?: boolean;
}

interface FmgBurgRaw {
  i?: number;
  name?: string;
  cell?: number;
  state?: number;
  x?: number;
  y?: number;
  population?: number;
  capital?: number | boolean;
  removed?: boolean;
  port?: number | boolean;
  walls?: number | boolean;
  citadel?: number | boolean;
  plaza?: number | boolean;
  temple?: number | boolean;
  shanty?: number | boolean;
}

/** FMG often encodes flags as 0/1; port may be a feature/cell id. */
function fmgFlag(value: number | boolean | undefined): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  return false;
}

interface FmgCultureRaw {
  i?: number;
  name?: string;
  color?: string;
  removed?: boolean;
}

interface BiomeInfo {
  habitability: number;
  name: string;
  color: string;
}

/**
 * Parse an Azgaar Fantasy-Map-Generator `.map` file into a World (year 0).
 * Supports classic CRLF line layout (states@14, burgs@15, cell CSVs@16/17/21/25).
 */
export function parseMap(raw: string, options: ParseMapOptions = {}): World {
  const lines = splitMapLines(raw);
  if (lines.length < MIN_LINES) {
    throw new MapParseError(
      `MAP file too short: expected ≥${MIN_LINES} records, got ${lines.length}`,
    );
  }

  const header = lines[0].split("|");
  if (header.length < 6) {
    throw new MapParseError("MAP header (line 0) is malformed");
  }

  const fmgVersion = header[0]?.trim() ?? "";
  if (!fmgVersion) {
    throw new MapParseError("Missing FMG version in header");
  }

  const mapSeed = header[3] ?? "";
  const graphWidth = Number(header[4]);
  const graphHeight = Number(header[5]);
  if (!Number.isFinite(graphWidth) || !Number.isFinite(graphHeight)) {
    throw new MapParseError("Invalid graph dimensions in header");
  }

  const { populationRate, mapName } = parseSettings(lines[1] ?? "");
  const biomes = parseBiomes(lines[3] ?? "");
  const mapSvg = extractMapSvg(lines[5] ?? "");

  let statesRaw: FmgStateRaw[];
  let burgsRaw: FmgBurgRaw[];
  try {
    statesRaw = JSON.parse(lines[14] || "[]") as FmgStateRaw[];
    burgsRaw = JSON.parse(lines[15] || "[]") as FmgBurgRaw[];
  } catch (error) {
    throw new MapParseError(
      `Failed to parse states/burgs JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  const cultures = parseCulturesSoft(lines[13] ?? "");
  const biomesCsv = parseCsvNumbers(lines[16] ?? "");
  const burgCsv = parseCsvNumbers(lines[17] ?? "");
  const cultureCsv = parseCsvNumbers(lines[19] ?? "");
  const popCsv = parseCsvNumbers(lines[21] ?? "");
  const stateCsv = parseCsvNumbers(lines[25] ?? "");

  const cellCount = Math.max(
    biomesCsv.length,
    burgCsv.length,
    cultureCsv.length,
    popCsv.length,
    stateCsv.length,
  );
  if (cellCount === 0) {
    throw new MapParseError("No cell data found in MAP file");
  }

  const burgs: Burg[] = burgsRaw
    .filter((b) => b && typeof b.i === "number" && b.i > 0 && !b.removed && b.name)
    .map((b) => {
      const population = Math.max(0, Number(b.population) || 0);
      return {
        id: b.i as number,
        name: b.name as string,
        cellId: typeof b.cell === "number" ? b.cell : 0,
        stateId: typeof b.state === "number" ? b.state : 0,
        x: Number(b.x) || 0,
        y: Number(b.y) || 0,
        population,
        capital: Boolean(b.capital),
        wealth: Math.round(population * 10),
        port: fmgFlag(b.port),
        walls: fmgFlag(b.walls),
        citadel: fmgFlag(b.citadel),
        plaza: fmgFlag(b.plaza),
        temple: fmgFlag(b.temple),
        shanty: fmgFlag(b.shanty),
      };
    });

  const draftCells: Omit<Cell, "x" | "y">[] = [];
  for (let id = 0; id < cellCount; id += 1) {
    const biome = Math.trunc(biomesCsv[id] ?? 0);
    const info = biomes.get(biome);
    draftCells.push({
      id,
      biome,
      biomeColor: info?.color ?? DEFAULT_BIOME_COLORS[biome] ?? "#9aa58c",
      stateId: Math.trunc(stateCsv[id] ?? 0),
      burgId: Math.trunc(burgCsv[id] ?? 0),
      cultureId: Math.trunc(cultureCsv[id] ?? 0),
      pop: Math.max(0, popCsv[id] ?? 0),
      habitability: info?.habitability ?? defaultHabitability(biome),
    });
  }

  const cells = layoutCells(draftCells, burgs, graphWidth, graphHeight);

  const states: State[] = statesRaw
    .filter((s) => s && typeof s.i === "number" && s.i > 0 && !s.removed)
    .map((s) => ({
      id: s.i as number,
      name: s.name?.trim() || `State ${s.i}`,
      color: s.color || "#888888",
      capitalBurgId: typeof s.capital === "number" ? s.capital : 0,
      wealth: 0,
      expansionism: Number.isFinite(s.expansionism) ? Number(s.expansionism) : 1,
    }));

  const statesWithWealth = states.map((state) => {
    const urban = burgs
      .filter((b) => b.stateId === state.id)
      .reduce((sum, b) => sum + b.population, 0);
    const rural = cells
      .filter((c) => c.stateId === state.id)
      .reduce((sum, c) => sum + c.pop, 0);
    return {
      ...state,
      wealth: Math.round((urban * 12 + rural * 4) * Math.max(0.5, state.expansionism)),
    };
  });

  const { routes, cellRoutes } = parseRoutesFromLines(lines);

  return {
    meta: {
      fmgVersion,
      mapName,
      graphWidth,
      graphHeight,
      populationRate,
      year: 0,
      // Prefer caller override; else FMG header seed so cohorts diverge per map.
      seed:
        options.seed ??
        ([mapSeed.trim(), mapName.trim()].filter(Boolean).join("|") ||
          "back-life"),
      mapSeed,
    },
    cells,
    burgs,
    states: statesWithWealth,
    cultures,
    events: [],
    mapSvg,
    routes,
    cellRoutes,
  };
}

/** Soft-parse FMG cultures JSON (line 13). Empty / malformed → []. */
function parseCulturesSoft(line: string): Culture[] {
  const trimmed = line.trim();
  if (!trimmed || trimmed === "[]") return [];
  try {
    const raw = JSON.parse(trimmed) as FmgCultureRaw[];
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((c) => c && typeof c.i === "number" && c.i > 0 && !c.removed)
      .map((c) => ({
        id: c.i as number,
        name: c.name?.trim() || `Culture ${c.i}`,
        color: c.color || "#888888",
      }));
  } catch {
    return [];
  }
}

function extractMapSvg(line: string): string | null {
  const trimmed = line.trim();
  if (!trimmed.toLowerCase().includes("<svg")) return null;
  // Synthetic/empty placeholders are useless as a viewer surface.
  if (trimmed.length < 200) return null;
  const normalized = normalizeFmgSvgForHtml(trimmed);
  // Guard blob HTML: break out of any embedded script closers.
  return normalized.replace(/<\/script/gi, "<\\/script");
}

/** Place cells on a lattice; pin cells that host burgs to burg coordinates. */
function layoutCells(
  draft: readonly Omit<Cell, "x" | "y">[],
  burgs: readonly Burg[],
  width: number,
  height: number,
): Cell[] {
  const burgByCell = new Map<number, Burg>();
  for (const burg of burgs) {
    if (!burgByCell.has(burg.cellId)) burgByCell.set(burg.cellId, burg);
  }

  const cols = Math.max(1, Math.ceil(Math.sqrt(draft.length)));
  const rows = Math.max(1, Math.ceil(draft.length / cols));

  return draft.map((cell, index) => {
    const burg = burgByCell.get(cell.id);
    if (burg) {
      return { ...cell, x: burg.x, y: burg.y };
    }
    const col = index % cols;
    const row = Math.floor(index / cols);
    return {
      ...cell,
      x: ((col + 0.5) / cols) * width,
      y: ((row + 0.5) / rows) * height,
    };
  });
}

function splitMapLines(raw: string): string[] {
  const normalized = raw.replace(/^\uFEFF/, "");
  if (normalized.includes("\r\n")) {
    return normalized.split("\r\n");
  }
  return normalized.split("\n");
}

function parseSettings(line: string): { populationRate: number; mapName: string } {
  const trimmed = line.trim();
  if (trimmed.startsWith("{")) {
    try {
      const json = JSON.parse(trimmed) as {
        units?: { population?: { scale?: number } };
        lore?: { name?: string };
        populationRate?: number;
        mapName?: string;
      };
      const populationRate =
        json.units?.population?.scale ?? json.populationRate ?? 1000;
      const mapName = json.lore?.name ?? json.mapName ?? "Unnamed";
      return {
        populationRate:
          Number.isFinite(populationRate) && populationRate > 0 ? populationRate : 1000,
        mapName: mapName || "Unnamed",
      };
    } catch {
      // fall through
    }
  }

  const parts = line.split("|");
  const populationRate = Number(parts[12]) || 1000;
  const mapName =
    [parts[20], parts[19]].map((v) => v?.trim()).find((v) => v && v.length > 0) ||
    "Unnamed";
  return { populationRate, mapName };
}

function parseBiomes(line: string): Map<number, BiomeInfo> {
  const map = new Map<number, BiomeInfo>();
  const trimmed = line.trim();
  if (!trimmed) return map;

  if (trimmed.startsWith("[")) {
    try {
      const arr = JSON.parse(trimmed) as Array<{
        i?: number;
        habitability?: number;
        name?: string;
        color?: string;
      }>;
      for (const b of arr) {
        if (typeof b.i === "number") {
          map.set(b.i, {
            habitability: Number.isFinite(b.habitability) ? Number(b.habitability) : 50,
            name: b.name ?? `Biome ${b.i}`,
            color: b.color || DEFAULT_BIOME_COLORS[b.i] || "#9aa58c",
          });
        }
      }
      return map;
    } catch {
      return map;
    }
  }

  const parts = trimmed.split("|");
  let biomeId = 0;
  for (let i = 0; i + 2 < parts.length; i += 3) {
    const color = parts[i] || DEFAULT_BIOME_COLORS[biomeId] || "#9aa58c";
    const hab = Number(parts[i + 1]);
    const name = parts[i + 2] ?? `Biome ${biomeId}`;
    map.set(biomeId, {
      habitability: Number.isFinite(hab) ? hab : 50,
      name,
      color,
    });
    biomeId += 1;
  }
  return map;
}

function parseCsvNumbers(line: string): number[] {
  if (!line.trim()) return [];
  return line.split(",").map((v) => {
    const n = Number(v);
    return Number.isFinite(n) ? n : 0;
  });
}

function defaultHabitability(biome: number): number {
  if (biome <= 0) return 0;
  if (biome >= 10) return 20;
  return 50;
}
