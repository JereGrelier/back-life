import type { World } from "@back-life/shared";
import { afterEach, describe, expect, it } from "vitest";
import { createMemoryKv } from "./kvStore";
import { EMPTY_FOLLOW } from "./follow";
import {
  DEFAULT_PREFS,
  loadSession,
  loadSessionFromLocalStorage,
  normalizeWorld,
  parseSession,
  saveSession,
  serializeSession,
  SESSION_KEY,
  setSessionKv,
  type PersistedSession,
  type SessionSnapshot,
} from "./sessionPersist";

const world: World = {
  meta: {
    fmgVersion: "1",
    mapName: "t",
    graphWidth: 10,
    graphHeight: 10,
    populationRate: 1000,
    year: 2,
    seed: "t",
    mapSeed: "t",
  },
  cells: [
    {
      id: 0,
      biome: 1,
      biomeColor: "#ccc",
      stateId: 1,
      burgId: 0,
      cultureId: 0,
      pop: 1,
      habitability: 50,
      x: 1,
      y: 1,
    },
  ],
  burgs: [],
  states: [{ id: 1, name: "A", color: "#a00", capitalBurgId: 0, wealth: 1, expansionism: 1 }],
  cultures: [],
  events: [],
  mapSvg: null,
  routes: [],
  cellRoutes: {},
};

afterEach(() => {
  setSessionKv(null);
});

describe("sessionPersist", () => {
  it("roundtrips snapshot with agents + follow", () => {
    const snapshot: SessionSnapshot = {
      prefs: DEFAULT_PREFS,
      world,
      agents: [],
      roster: [],
      follow: EMPTY_FOLLOW,
      rngState: 99,
    };
    const again = parseSession(serializeSession(snapshot));
    expect(again).not.toBeNull();
    expect(again!.world.meta.year).toBe(2);
    expect(again!.prefs.heatmapEnabled).toBe(true);
    expect(again!.prefs.theme).toBe("dark");
    expect(again!.agents).toEqual([]);
    expect(again!.follow).toEqual(EMPTY_FOLLOW);
    expect(again!.rngState).toBe(99);
  });

  it("normalizes papyrus theme and defaults missing theme", () => {
    const withPapyrus = parseSession(
      serializeSession({
        prefs: { ...DEFAULT_PREFS, theme: "papyrus" },
        world,
        agents: [],
        roster: [],
        follow: EMPTY_FOLLOW,
        rngState: null,
      }),
    );
    expect(withPapyrus!.prefs.theme).toBe("papyrus");

    const legacyPrefs = JSON.stringify({
      prefs: {
        heatmapEnabled: true,
        driftEnabled: true,
        glyphsEnabled: true,
        pauseOnAlert: true,
        speed: 5,
      },
      world,
    });
    expect(parseSession(legacyPrefs)!.prefs.theme).toBe("dark");
  });

  it("accepts legacy world-only JSON", () => {
    const legacy = JSON.stringify({ prefs: DEFAULT_PREFS, world });
    const again = parseSession(legacy);
    expect(again).not.toBeNull();
    expect(again!.agents).toEqual([]);
  });

  it("migrates legacy single follow shape", () => {
    const legacy = JSON.stringify({
      prefs: DEFAULT_PREFS,
      world,
      agents: [],
      follow: { kind: "person", id: 42 },
    });
    const again = parseSession(legacy);
    expect(again!.follow).toEqual({ personIds: [42], burgId: null });
  });

  it("normalizeWorld backfills missing burg settlement flags", () => {
    const legacyBurg = {
      id: 1,
      name: "Old",
      cellId: 0,
      stateId: 1,
      x: 1,
      y: 1,
      population: 2,
      capital: true,
      wealth: 1,
    };
    const normalized = normalizeWorld({
      ...world,
      burgs: [legacyBurg as World["burgs"][number]],
    });
    expect(normalized.burgs[0]).toMatchObject({
      port: false,
      walls: false,
      citadel: false,
      plaza: false,
      temple: false,
      shanty: false,
    });
  });

  it("rejects garbage", () => {
    expect(parseSession("{")).toBeNull();
    expect(parseSession("{}")).toBeNull();
  });

  it("saves and loads session + checkpoints via kv", async () => {
    const kv = createMemoryKv();
    setSessionKv(kv);
    const persisted: PersistedSession = {
      prefs: DEFAULT_PREFS,
      world,
      agents: [],
      roster: [],
      follow: { personIds: [], burgId: 1 },
      rngState: 7,
      checkpoints: [
        {
          year: 1,
          world: { ...world, meta: { ...world.meta, year: 1 }, mapSvg: null },
          agents: [],
          roster: [],
          rngState: 3,
        },
      ],
    };
    await saveSession(persisted, kv);
    const again = await loadSession(kv);
    expect(again?.rngState).toBe(7);
    expect(again?.follow).toEqual({ personIds: [], burgId: 1 });
    expect(again?.checkpoints).toHaveLength(1);
    expect(again?.checkpoints[0]?.year).toBe(1);
  });

  it("migrates localStorage v2 into kv and keeps crash pad", async () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => {
        memory.set(k, v);
      },
      removeItem: (k: string) => {
        memory.delete(k);
      },
    };
    const legacy: SessionSnapshot = {
      prefs: DEFAULT_PREFS,
      world,
      agents: [],
      roster: [],
      follow: EMPTY_FOLLOW,
      rngState: 1,
    };
    storage.setItem(SESSION_KEY, serializeSession(legacy));
    expect(loadSessionFromLocalStorage(storage)).not.toBeNull();

    const kv = createMemoryKv();
    const again = await loadSession(kv, storage);
    expect(again?.world.meta.year).toBe(2);
    expect(again?.checkpoints).toEqual([]);
    expect(storage.getItem(SESSION_KEY)).not.toBeNull();
    expect(await loadSession(kv, storage)).toEqual(again);
  });

  it("drops corrupt idb blob and falls back to localStorage", async () => {
    const memory = new Map<string, string>();
    const storage = {
      getItem: (k: string) => memory.get(k) ?? null,
      setItem: (k: string, v: string) => {
        memory.set(k, v);
      },
      removeItem: (k: string) => {
        memory.delete(k);
      },
    };
    storage.setItem(
      SESSION_KEY,
      serializeSession({
        prefs: DEFAULT_PREFS,
        world,
        agents: [],
        roster: [],
        follow: EMPTY_FOLLOW,
        rngState: 5,
      }),
    );
    const kv = createMemoryKv([["session.v3", { world: { nope: true } }]]);
    const again = await loadSession(kv, storage);
    expect(again?.rngState).toBe(5);
    expect(await kv.get("session.v3")).toMatchObject({ rngState: 5 });
  });
});
