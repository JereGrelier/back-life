import {
  assertWorld,
  coerceCohort,
  coerceRoster,
  type ColdNpc,
  type Person,
  type World,
} from "@back-life/shared";
import type { FollowTarget } from "./follow";
import { createIdbKv, createMemoryKv, type KvStore } from "./kvStore";
import type { YearCheckpoint } from "./yearSnapshots";

/** localStorage keys (legacy — migrated once into IndexedDB). */
export const SESSION_KEY = "back-life.session.v2";
const SESSION_KEY_LEGACY = "back-life.session.v1";

/** IndexedDB object key for the persisted session blob. */
export const SESSION_IDB_KEY = "session.v3";

export type UiTheme = "dark" | "papyrus";

export interface SessionPrefs {
  readonly heatmapEnabled: boolean;
  readonly driftEnabled: boolean;
  readonly glyphsEnabled: boolean;
  readonly routesEnabled: boolean;
  readonly frontierEnabled: boolean;
  readonly pauseOnAlert: boolean;
  readonly speed: 1 | 5 | 20;
  readonly theme: UiTheme;
}

export interface SessionSnapshot {
  readonly prefs: SessionPrefs;
  readonly world: World;
  readonly agents: readonly Person[];
  /** Cold named NPCs (O4); empty on legacy sessions. */
  readonly roster: readonly ColdNpc[];
  readonly follow: FollowTarget;
  /** Opaque Mulberry32 state; null = cold-start from seed|sim. */
  readonly rngState: number | null;
}

/** Session plus replay ring (mapSvg already stripped in checkpoints). */
export interface PersistedSession extends SessionSnapshot {
  readonly checkpoints: readonly YearCheckpoint[];
}

export const DEFAULT_PREFS: SessionPrefs = {
  heatmapEnabled: true,
  driftEnabled: true,
  glyphsEnabled: true,
  routesEnabled: true,
  frontierEnabled: true,
  pauseOnAlert: true,
  speed: 5,
  theme: "dark",
};

let defaultKv: KvStore | null = null;

function browserKv(): KvStore {
  if (!defaultKv) {
    defaultKv =
      typeof indexedDB !== "undefined" ? createIdbKv() : createMemoryKv();
  }
  return defaultKv;
}

/** Tests: inject a memory store; pass `null` to restore browser default. */
export function setSessionKv(store: KvStore | null): void {
  defaultKv = store;
}

export function serializeSession(snapshot: SessionSnapshot): string {
  return JSON.stringify(snapshot);
}

export function parseSession(raw: string): PersistedSession | null {
  try {
    const data = JSON.parse(raw) as Partial<SessionSnapshot> & {
      world?: World;
      checkpoints?: unknown;
    };
    if (!data || typeof data !== "object" || !data.world) return null;
    return normalizeSnapshot(data);
  } catch {
    return null;
  }
}

function normalizeSnapshot(
  data: Partial<SessionSnapshot> & { world?: World; checkpoints?: unknown },
): PersistedSession | null {
  try {
    if (!data.world) return null;
    assertWorld(data.world as World);
    const world = normalizeWorld(data.world as World);
    const prefs = normalizePrefs(data.prefs);
    const agents = normalizeAgents(data.agents);
    const roster = normalizeRoster(
      (data as Partial<SessionSnapshot>).roster,
      agents,
      world.meta.year,
    );
    const follow = normalizeFollow(data.follow);
    const rngState = normalizeRngState(data.rngState);
    const checkpoints = normalizeCheckpoints(data.checkpoints);
    return { prefs, world, agents, roster, follow, rngState, checkpoints };
  } catch {
    return null;
  }
}

/** Sync localStorage read (migration / crash pad / tests). */
export function loadSessionFromLocalStorage(
  storage: Pick<Storage, "getItem"> = localStorage,
): PersistedSession | null {
  try {
    const raw = storage.getItem(SESSION_KEY) ?? storage.getItem(SESSION_KEY_LEGACY);
    if (!raw) return null;
    return parseSession(raw);
  } catch {
    return null;
  }
}

export async function loadSession(
  kv: KvStore = browserKv(),
  legacyStorage: Pick<Storage, "getItem" | "setItem" | "removeItem"> | null =
    typeof localStorage !== "undefined" ? localStorage : null,
): Promise<PersistedSession | null> {
  try {
    const raw = await kv.get(SESSION_IDB_KEY);
    if (raw != null && typeof raw === "object") {
      const parsed = normalizeSnapshot(
        raw as Partial<SessionSnapshot> & { world?: World },
      );
      if (parsed) return parsed;
      // Corrupt blob — drop it and try localStorage crash pad / legacy.
      try {
        await kv.delete(SESSION_IDB_KEY);
      } catch {
        // ignore
      }
    }
  } catch {
    // Fall through to localStorage.
  }

  const legacy = legacyStorage ? loadSessionFromLocalStorage(legacyStorage) : null;
  if (!legacy) return null;
  // Best-effort promote to IDB; LS remains the unload crash pad.
  try {
    await saveSession(legacy, kv, legacyStorage);
  } catch {
    // Still return legacy view even if IDB write failed.
  }
  return legacy;
}

export async function saveSession(
  snapshot: PersistedSession,
  kv: KvStore = browserKv(),
  emergencyStorage: Pick<Storage, "setItem"> | null =
    typeof localStorage !== "undefined" ? localStorage : null,
): Promise<void> {
  // Sync crash pad first (survives pagehide better than in-flight IDB).
  if (emergencyStorage) {
    try {
      emergencyStorage.setItem(
        SESSION_KEY,
        serializeSession({
          prefs: snapshot.prefs,
          world: snapshot.world,
          agents: snapshot.agents,
          roster: snapshot.roster,
          follow: snapshot.follow,
          rngState: snapshot.rngState,
        }),
      );
    } catch {
      // Quota / private mode — ignore.
    }
  }
  try {
    await kv.set(SESSION_IDB_KEY, {
      prefs: snapshot.prefs,
      world: snapshot.world,
      agents: snapshot.agents,
      roster: snapshot.roster,
      follow: snapshot.follow,
      rngState: snapshot.rngState,
      checkpoints: snapshot.checkpoints,
    });
  } catch {
    // Quota / private mode — ignore.
  }
}

function asBoolFlag(value: unknown): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number") return value > 0;
  return false;
}

/** Fill fields added after older snapshots (cultures, cultureId, event body, burg flags). */
export function normalizeWorld(world: World): World {
  const cultures = world.cultures ?? [];
  const cells = world.cells.map((cell) =>
    "cultureId" in cell && typeof cell.cultureId === "number"
      ? cell
      : { ...cell, cultureId: 0 },
  );
  const events = world.events.map((event) => {
    const withBody =
      typeof event.body === "string" ? event : { ...event, body: "" };
    const season = withBody.season;
    if (season === 0 || season === 1 || season === 2 || season === 3) {
      return { ...withBody, season };
    }
    if ("season" in withBody) {
      const { season: _drop, ...rest } = withBody;
      return rest;
    }
    return withBody;
  });
  const burgs = world.burgs.map((burg) => ({
    ...burg,
    port: asBoolFlag((burg as { port?: unknown }).port),
    walls: asBoolFlag((burg as { walls?: unknown }).walls),
    citadel: asBoolFlag((burg as { citadel?: unknown }).citadel),
    plaza: asBoolFlag((burg as { plaza?: unknown }).plaza),
    temple: asBoolFlag((burg as { temple?: unknown }).temple),
    shanty: asBoolFlag((burg as { shanty?: unknown }).shanty),
  }));
  return {
    ...world,
    cultures,
    cells,
    burgs,
    events,
    routes: world.routes ?? [],
    cellRoutes: world.cellRoutes ?? {},
  };
}

function normalizePrefs(raw: Partial<SessionPrefs> | undefined): SessionPrefs {
  const merged = { ...DEFAULT_PREFS, ...(raw ?? {}) };
  const speed =
    merged.speed === 1 || merged.speed === 5 || merged.speed === 20
      ? merged.speed
      : DEFAULT_PREFS.speed;
  const theme: UiTheme =
    merged.theme === "papyrus" || merged.theme === "dark"
      ? merged.theme
      : DEFAULT_PREFS.theme;
  return {
    heatmapEnabled: Boolean(merged.heatmapEnabled),
    driftEnabled: Boolean(merged.driftEnabled),
    glyphsEnabled: Boolean(merged.glyphsEnabled),
    routesEnabled:
      merged.routesEnabled === undefined ? true : Boolean(merged.routesEnabled),
    frontierEnabled:
      merged.frontierEnabled === undefined ? true : Boolean(merged.frontierEnabled),
    pauseOnAlert: Boolean(merged.pauseOnAlert),
    speed,
    theme,
  };
}

function normalizeAgents(raw: unknown): readonly Person[] {
  return coerceCohort(raw);
}

function normalizeRoster(
  raw: unknown,
  agents: readonly Person[],
  year: number,
): readonly ColdNpc[] {
  const fromBlob = coerceRoster(raw);
  if (fromBlob.length > 0) return fromBlob;
  // Legacy P1 sessions: derive a minimal roster from the hot cohort.
  return agents.map((person) => ({
    id: person.id,
    name: person.name,
    burgId: person.burgId,
    cultureId: person.cultureId,
    job: person.job,
    birthYear: year - person.age,
  }));
}

function normalizeFollow(raw: unknown): FollowTarget {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as { kind?: string; id?: number };
  if ((obj.kind === "person" || obj.kind === "burg") && typeof obj.id === "number" && obj.id > 0) {
    return { kind: obj.kind, id: obj.id };
  }
  return null;
}

function normalizeRngState(raw: unknown): number | null {
  if (typeof raw !== "number" || !Number.isFinite(raw)) return null;
  return raw >>> 0;
}

function normalizeCheckpoints(raw: unknown): readonly YearCheckpoint[] {
  if (!Array.isArray(raw)) return [];
  const out: YearCheckpoint[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const row = item as Partial<YearCheckpoint>;
    if (typeof row.year !== "number" || !Number.isFinite(row.year)) continue;
    if (!row.world || typeof row.world !== "object") continue;
    try {
      assertWorld(row.world as World);
    } catch {
      continue;
    }
    const agents = normalizeAgents(row.agents);
    const rngState =
      typeof row.rngState === "number" && Number.isFinite(row.rngState)
        ? row.rngState >>> 0
        : 0;
    const roster = normalizeRoster(
      (row as { roster?: unknown }).roster,
      agents,
      Math.trunc(row.year),
    );
    out.push({
      year: Math.trunc(row.year),
      world: { ...normalizeWorld(row.world as World), mapSvg: null },
      agents,
      roster,
      rngState,
    });
  }
  return out.sort((a, b) => a.year - b.year);
}

/** Drop follow targets that no longer exist in the loaded world/cohort/roster. */
export function sanitizeFollow(
  follow: FollowTarget,
  world: World,
  agents: readonly Person[],
  roster: readonly ColdNpc[] = [],
): FollowTarget {
  if (!follow) return null;
  if (follow.kind === "person") {
    return agents.some((a) => a.id === follow.id) ||
      roster.some((c) => c.id === follow.id)
      ? follow
      : null;
  }
  return world.burgs.some((b) => b.id === follow.id) ? follow : null;
}
