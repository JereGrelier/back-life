import { assertCohort, assertWorld, type Person, type World } from "@back-life/shared";
import type { FollowTarget } from "./follow";

export const SESSION_KEY = "back-life.session.v2";
/** Migrate once from v1 (world-only) sessions. */
const SESSION_KEY_LEGACY = "back-life.session.v1";

export interface SessionPrefs {
  readonly heatmapEnabled: boolean;
  readonly driftEnabled: boolean;
  readonly glyphsEnabled: boolean;
  readonly pauseOnAlert: boolean;
  readonly speed: 1 | 5 | 20;
}

export interface SessionSnapshot {
  readonly prefs: SessionPrefs;
  readonly world: World;
  readonly agents: readonly Person[];
  readonly follow: FollowTarget;
  /** Opaque Mulberry32 state; null = cold-start from seed|sim. */
  readonly rngState: number | null;
}

export const DEFAULT_PREFS: SessionPrefs = {
  heatmapEnabled: true,
  driftEnabled: true,
  glyphsEnabled: true,
  pauseOnAlert: true,
  speed: 5,
};

export function serializeSession(snapshot: SessionSnapshot): string {
  return JSON.stringify(snapshot);
}

export function parseSession(raw: string): SessionSnapshot | null {
  try {
    const data = JSON.parse(raw) as Partial<SessionSnapshot> & { world?: World };
    if (!data || typeof data !== "object" || !data.world) return null;
    assertWorld(data.world as World);
    const world = normalizeWorld(data.world as World);
    const prefs = normalizePrefs(data.prefs);
    const agents = normalizeAgents(data.agents);
    const follow = normalizeFollow(data.follow);
    const rngState = normalizeRngState(data.rngState);
    return { prefs, world, agents, follow, rngState };
  } catch {
    return null;
  }
}

export function loadSession(
  storage: Pick<Storage, "getItem"> = localStorage,
): SessionSnapshot | null {
  try {
    const raw = storage.getItem(SESSION_KEY) ?? storage.getItem(SESSION_KEY_LEGACY);
    if (!raw) return null;
    return parseSession(raw);
  } catch {
    return null;
  }
}

export function saveSession(
  snapshot: SessionSnapshot,
  storage: Pick<Storage, "setItem"> = localStorage,
): void {
  try {
    storage.setItem(SESSION_KEY, serializeSession(snapshot));
  } catch {
    // Quota / private mode — ignore.
  }
}

/** Fill fields added after older snapshots (cultures, cultureId, event body). */
function normalizeWorld(world: World): World {
  const cultures = world.cultures ?? [];
  const cells = world.cells.map((cell) =>
    "cultureId" in cell && typeof cell.cultureId === "number"
      ? cell
      : { ...cell, cultureId: 0 },
  );
  const events = world.events.map((event) =>
    typeof event.body === "string" ? event : { ...event, body: "" },
  );
  return {
    ...world,
    cultures,
    cells,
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
  return {
    heatmapEnabled: Boolean(merged.heatmapEnabled),
    driftEnabled: Boolean(merged.driftEnabled),
    glyphsEnabled: Boolean(merged.glyphsEnabled),
    pauseOnAlert: Boolean(merged.pauseOnAlert),
    speed,
  };
}

function normalizeAgents(raw: unknown): readonly Person[] {
  if (!Array.isArray(raw)) return [];
  try {
    assertCohort(raw as Person[]);
    return raw as Person[];
  } catch {
    return [];
  }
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

/** Drop follow targets that no longer exist in the loaded world/cohort. */
export function sanitizeFollow(
  follow: FollowTarget,
  world: World,
  agents: readonly Person[],
): FollowTarget {
  if (!follow) return null;
  if (follow.kind === "person") {
    return agents.some((a) => a.id === follow.id) ? follow : null;
  }
  return world.burgs.some((b) => b.id === follow.id) ? follow : null;
}
