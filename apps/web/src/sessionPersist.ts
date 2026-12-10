import { assertWorld, type World } from "@back-life/shared";

export const SESSION_KEY = "back-life.session.v1";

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
    const data = JSON.parse(raw) as Partial<SessionSnapshot>;
    if (!data || typeof data !== "object" || !data.world) return null;
    assertWorld(data.world as World);
    const world = normalizeWorld(data.world as World);
    const prefs = normalizePrefs(data.prefs);
    return { prefs, world };
  } catch {
    return null;
  }
}

export function loadSession(
  storage: Pick<Storage, "getItem"> = localStorage,
): SessionSnapshot | null {
  try {
    const raw = storage.getItem(SESSION_KEY);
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
  return { ...world, cultures, cells, events };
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
