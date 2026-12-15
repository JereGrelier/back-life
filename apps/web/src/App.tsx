import {
  demoteToCold,
  HOT_TARGET,
  prepareHotYear,
  ROSTER_SIZE,
  spawnRoster,
  syncRosterFromHot,
  tickAgentsYear,
} from "@back-life/agents";
import { parseMap } from "@back-life/fmg-import";
import {
  assertWorld,
  checkLore,
  createRng,
  type ColdNpc,
  type Person,
  type SimEvent,
  type World,
} from "@back-life/shared";
import { tick } from "@back-life/sim-core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CohortPanel } from "./CohortPanel";
import { EventJournal } from "./EventJournal";
import { filterEvents, type KindFilter } from "./filterEvents";
import {
  EMPTY_FOLLOW,
  clearFollow,
  followLabel,
  isFollowing,
  isFollowingPerson,
  primaryFollowPersonId,
  toggleBurgFollow,
  togglePersonFollow,
  type FollowState,
} from "./follow";
import { InspectPanel } from "./InspectPanel";
import { resolveEventFocus, type MapFocus } from "./eventFocus";
import { buildInspect, type InspectSelection } from "./inspect";
import { buildBurgChronicle } from "./burgChronicle";
import { parseBurgDeepLink, syncBurgDeepLink } from "./burgDeepLink";
import { BurgPanel } from "./BurgPanel";
import { buildLifeChronicle } from "./lifeChronicle";
import { LifePanel } from "./LifePanel";
import { MapView } from "./MapView";
import { ReplayBar } from "./ReplayBar";
import { SideShell, type SideTab } from "./SideShell";
import {
  DEFAULT_PREFS,
  loadSession,
  normalizeWorld,
  sanitizeFollow,
  saveSession,
  type SessionPrefs,
  type UiTheme,
} from "./sessionPersist";
import { StatsStrip } from "./StatsStrip";
import { TimeControls, type Speed } from "./TimeControls";
import { buildWorldStats } from "./worldStats";
import { createSnapshotRing } from "./yearSnapshots";

const ALERT_KINDS = new Set(["war", "famine", "plague"]);

export function App() {
  const [world, setWorld] = useState<World | null>(null);
  const [agents, setAgents] = useState<readonly Person[]>([]);
  const [roster, setRoster] = useState<readonly ColdNpc[]>([]);
  const [baseline, setBaseline] = useState<World | null>(null);
  const [baselineAgents, setBaselineAgents] = useState<readonly Person[]>([]);
  const [baselineRoster, setBaselineRoster] = useState<readonly ColdNpc[]>([]);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(DEFAULT_PREFS.speed);
  const [error, setError] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [inspectSelection, setInspectSelection] = useState<InspectSelection | null>(null);
  const [follow, setFollow] = useState<FollowState>(EMPTY_FOLLOW);
  const [heatmapEnabled, setHeatmapEnabled] = useState(DEFAULT_PREFS.heatmapEnabled);
  const [driftEnabled, setDriftEnabled] = useState(DEFAULT_PREFS.driftEnabled);
  const [glyphsEnabled, setGlyphsEnabled] = useState(DEFAULT_PREFS.glyphsEnabled);
  const [routesEnabled, setRoutesEnabled] = useState(DEFAULT_PREFS.routesEnabled);
  const [frontierEnabled, setFrontierEnabled] = useState(DEFAULT_PREFS.frontierEnabled);
  const [pauseOnAlert, setPauseOnAlert] = useState(DEFAULT_PREFS.pauseOnAlert);
  const [theme, setTheme] = useState<UiTheme>(DEFAULT_PREFS.theme);
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [sideTab, setSideTab] = useState<SideTab>("lives");
  const [booted, setBooted] = useState(false);
  const [snapVersion, setSnapVersion] = useState(0);
  const focusTokenRef = useRef(0);
  const rngRef = useRef(createRng("back-life"));
  const worldRef = useRef<World | null>(null);
  const agentsRef = useRef<readonly Person[]>([]);
  const rosterRef = useRef<readonly ColdNpc[]>([]);
  const followRef = useRef<FollowState>(EMPTY_FOLLOW);
  const pauseOnAlertRef = useRef(pauseOnAlert);
  const saveTimerRef = useRef<number | null>(null);
  const ringRef = useRef(createSnapshotRing(60));

  pauseOnAlertRef.current = pauseOnAlert;
  followRef.current = follow;

  const commitWorld = useCallback((next: World | null) => {
    worldRef.current = next;
    setWorld(next);
  }, []);

  const commitAgents = useCallback((next: readonly Person[]) => {
    agentsRef.current = next;
    setAgents(next);
  }, []);

  const commitRoster = useCallback((next: readonly ColdNpc[]) => {
    rosterRef.current = next;
    setRoster(next);
  }, []);

  const prefs: SessionPrefs = useMemo(
    () => ({
      heatmapEnabled,
      driftEnabled,
      glyphsEnabled,
      routesEnabled,
      frontierEnabled,
      pauseOnAlert,
      speed,
      theme,
    }),
    [
      heatmapEnabled,
      driftEnabled,
      glyphsEnabled,
      routesEnabled,
      frontierEnabled,
      pauseOnAlert,
      speed,
      theme,
    ],
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const flushSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const current = worldRef.current;
    if (!current) return;
    void saveSession({
      world: current,
      agents: agentsRef.current,
      roster: rosterRef.current,
      follow: followRef.current,
      prefs: prefsRef.current,
      rngState: rngRef.current.getState(),
      checkpoints: ringRef.current.list(),
    });
  }, []);

  const scheduleSave = useCallback(() => {
    if (!worldRef.current) return;
    if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      const current = worldRef.current;
      if (!current) return;
      void saveSession({
        world: current,
        agents: agentsRef.current,
        roster: rosterRef.current,
        follow: followRef.current,
        prefs: prefsRef.current,
        rngState: rngRef.current.getState(),
        checkpoints: ringRef.current.list(),
      });
    }, 400);
  }, []);

  const pushCheckpoint = useCallback(
    (
      nextWorld: World,
      nextAgents: readonly Person[],
      nextRoster: readonly ColdNpc[] = rosterRef.current,
    ) => {
      ringRef.current.push(
        nextWorld,
        nextAgents,
        rngRef.current.getState(),
        nextRoster,
      );
      setSnapVersion((v) => v + 1);
    },
    [],
  );

  const seedPopulation = useCallback(
    (
      nextWorld: World,
      spawnRng: ReturnType<typeof createRng>,
      existingAgents?: readonly Person[],
      existingRoster?: readonly ColdNpc[],
    ): { agents: readonly Person[]; roster: readonly ColdNpc[] } => {
      if (existingAgents && existingAgents.length > 0) {
        let roster =
          existingRoster && existingRoster.length > 0
            ? existingRoster
            : syncRosterFromHot([], existingAgents, nextWorld.meta.year);
        // One-time O4 upgrade: expand a tiny legacy roster toward ROSTER_SIZE.
        if (roster.length < ROSTER_SIZE) {
          const filler = spawnRoster(nextWorld, spawnRng, { count: ROSTER_SIZE });
          const byId = new Map(filler.map((c) => [c.id, c]));
          for (const row of roster) byId.set(row.id, row);
          for (const person of existingAgents) {
            byId.set(person.id, demoteToCold(person, nextWorld.meta.year));
          }
          roster = [...byId.values()]
            .sort((a, b) => a.id - b.id)
            .slice(0, ROSTER_SIZE);
        } else {
          roster = syncRosterFromHot(roster, existingAgents, nextWorld.meta.year);
        }
        return { agents: existingAgents, roster };
      }
      const hasLife = nextWorld.events.some((e) => e.kind === "life");
      // Avoid respawning over an old life journal.
      if (hasLife) return { agents: [], roster: existingRoster ?? [] };

      const roster = spawnRoster(nextWorld, spawnRng, { count: ROSTER_SIZE });
      const prepared = prepareHotYear({
        roster,
        world: nextWorld,
        previousHot: [],
        followPersonId: null,
        rng: createRng(`${nextWorld.meta.seed}|hot`),
      });
      return { agents: prepared.hot, roster };
    },
    [],
  );

  const selectEventById = useCallback((eventId: string) => {
    const current = worldRef.current;
    if (!current) return;
    const event = current.events.find((e) => e.id === eventId);
    if (!event) return;
    setKindFilter("all");
    setInspectSelection(null);
    setSelectedEventId(event.id);
    focusTokenRef.current += 1;
    setFocus(resolveEventFocus(event, current, focusTokenRef.current));
  }, []);

  const advanceOnce = useCallback(() => {
    const current = worldRef.current;
    if (!current) return;
    const prevLen = current.events.length;
    let next = tick(current, rngRef.current);
    const priorFollow = followRef.current;
    const prepared = prepareHotYear({
      roster: rosterRef.current,
      world: next,
      previousHot: agentsRef.current,
      followPersonIds: priorFollow.personIds,
      rng: rngRef.current,
    });
    const agentResult = tickAgentsYear(next, prepared.hot, rngRef.current, {
      roster: rosterRef.current,
    });
    next = agentResult.world;
    const nextRoster = syncRosterFromHot(
      rosterRef.current,
      agentResult.agents,
      next.meta.year,
    );
    const loreIssues = checkLore(next, {
      agents: agentResult.agents,
      roster: nextRoster,
      throwOnIssue: false,
    });
    if (loreIssues.length > 0 && import.meta.env.DEV) {
      console.warn("[lore]", loreIssues);
    }
    commitWorld(next);
    commitAgents(agentResult.agents);
    commitRoster(nextRoster);
    pushCheckpoint(next, agentResult.agents, nextRoster);
    const followed = sanitizeFollow(
      priorFollow,
      next,
      agentResult.agents,
      nextRoster,
    );
    followRef.current = followed;
    setFollow(followed);
    setInspectSelection((prev) => {
      if (!prev || prev.kind !== "person") return prev;
      // Inspect body only resolves hot agents.
      return agentResult.agents.some((a) => a.id === prev.id) ? prev : null;
    });

    if (pauseOnAlertRef.current) {
      const fresh = next.events.slice(prevLen);
      const alert = fresh.find((e) => ALERT_KINDS.has(e.kind));
      const followHit = fresh.find((e) => {
        if (
          priorFollow.personIds.some(
            (id) => e.payload.personId === id || e.payload.otherId === id,
          )
        ) {
          return true;
        }
        if (priorFollow.burgId == null) return false;
        return (
          e.payload.burgId === priorFollow.burgId ||
          e.payload.fromBurgId === priorFollow.burgId
        );
      });
      const pauseOn = alert ?? followHit;
      if (pauseOn) {
        setPlaying(false);
        setKindFilter("all");
        setSelectedEventId(pauseOn.id);
        setSideTab("journal");
        focusTokenRef.current += 1;
        setFocus(resolveEventFocus(pauseOn, next, focusTokenRef.current));
      }
    }
  }, [commitAgents, commitRoster, commitWorld, pushCheckpoint]);

  const clearInspect = useCallback(() => {
    setInspectSelection(null);
    setFocus(null);
  }, []);

  const openDetailTab = useCallback(() => {
    setSideTab("detail");
  }, []);

  const focusOnPoint = useCallback((x: number, y: number, label: string) => {
    focusTokenRef.current += 1;
    setFocus({ x, y, label, token: focusTokenRef.current });
  }, []);

  const selectBurg = useCallback(
    (burgId: number | null) => {
      if (burgId == null) {
        clearInspect();
        return;
      }
      const current = worldRef.current;
      const burg = current?.burgs.find((b) => b.id === burgId);
      if (!burg) return;
      setInspectSelection({ kind: "burg", id: burgId });
      focusOnPoint(burg.x, burg.y, burg.name);
      openDetailTab();
    },
    [clearInspect, focusOnPoint, openDetailTab],
  );

  const inspectRef = useRef(inspectSelection);
  inspectRef.current = inspectSelection;
  const prevInspectKindRef = useRef<InspectSelection["kind"] | null>(null);

  // B2 Pass A: write `#burg=<id>` on burg inspect; clear only when leaving a burg.
  useEffect(() => {
    if (!booted) return;
    const prevKind = prevInspectKindRef.current;
    prevInspectKindRef.current = inspectSelection?.kind ?? null;
    if (inspectSelection?.kind === "burg") {
      syncBurgDeepLink(inspectSelection.id);
      return;
    }
    if (prevKind === "burg") syncBurgDeepLink(null);
  }, [inspectSelection, booted]);

  // Apply hash on load / manual hashchange (replaceState does not fire this).
  useEffect(() => {
    if (!world || !booted) return;
    const applyHash = () => {
      const id = parseBurgDeepLink(window.location.hash);
      if (id == null) return;
      const cur = inspectRef.current;
      if (cur?.kind === "burg" && cur.id === id) return;
      selectBurg(id);
    };
    applyHash();
    window.addEventListener("hashchange", applyHash);
    return () => window.removeEventListener("hashchange", applyHash);
  }, [world, booted, selectBurg]);

  const selectState = useCallback(
    (stateId: number) => {
      const current = worldRef.current;
      const state = current?.states.find((s) => s.id === stateId);
      if (!state || !current) return;
      setInspectSelection({ kind: "state", id: stateId });
      openDetailTab();
      const capital = current.burgs.find((b) => b.id === state.capitalBurgId);
      if (capital) {
        focusOnPoint(capital.x, capital.y, state.name);
        return;
      }
      const burgs = current.burgs.filter((b) => b.stateId === stateId);
      if (burgs.length > 0) {
        const x = burgs.reduce((sum, b) => sum + b.x, 0) / burgs.length;
        const y = burgs.reduce((sum, b) => sum + b.y, 0) / burgs.length;
        focusOnPoint(x, y, state.name);
      }
    },
    [focusOnPoint, openDetailTab],
  );

  const selectPerson = useCallback(
    (personId: number) => {
      const person = agentsRef.current.find((a) => a.id === personId);
      const current = worldRef.current;
      if (!person || !current) return;
      setInspectSelection({ kind: "person", id: personId });
      openDetailTab();
      const burg = current.burgs.find((b) => b.id === person.burgId);
      if (burg) focusOnPoint(burg.x, burg.y, person.name);
    },
    [focusOnPoint, openDetailTab],
  );

  const toggleFollowPerson = useCallback((personId: number) => {
    setFollow((prev) => togglePersonFollow(prev, personId));
  }, []);

  const toggleFollowBurg = useCallback((burgId: number) => {
    setFollow((prev) => toggleBurgFollow(prev, burgId));
  }, []);

  const applyPrefs = useCallback((next: SessionPrefs) => {
    setHeatmapEnabled(next.heatmapEnabled);
    setDriftEnabled(next.driftEnabled);
    setGlyphsEnabled(next.glyphsEnabled);
    setRoutesEnabled(next.routesEnabled);
    setFrontierEnabled(next.frontierEnabled);
    setPauseOnAlert(next.pauseOnAlert);
    setSpeed(next.speed);
    setTheme(next.theme);
  }, []);

  const bootWorld = useCallback(
    (
      parsed: World,
      existingAgents?: readonly Person[],
      existingFollow?: FollowState,
      existingRngState?: number | null,
      existingRoster?: readonly ColdNpc[],
    ) => {
      const spawnRng = createRng(parsed.meta.seed);
      const seeded = seedPopulation(
        parsed,
        spawnRng,
        existingAgents,
        existingRoster,
      );
      // Sim ticks use a dedicated stream (spawn never pollutes it).
      rngRef.current = createRng(`${parsed.meta.seed}|sim`);
      if (existingRngState != null) {
        rngRef.current.setState(existingRngState);
      }
      commitWorld(parsed);
      commitAgents(seeded.agents);
      commitRoster(seeded.roster);
      setBaseline(parsed);
      setBaselineAgents(seeded.agents);
      setBaselineRoster(seeded.roster);
      ringRef.current.clear();
      pushCheckpoint(parsed, seeded.agents);
      setFollow(
        sanitizeFollow(
          existingFollow ?? EMPTY_FOLLOW,
          parsed,
          seeded.agents,
          seeded.roster,
        ),
      );
      setPlaying(false);
      setFocus(null);
      setSelectedEventId(null);
      setInspectSelection(null);
      setError(null);
    },
    [commitAgents, commitRoster, commitWorld, pushCheckpoint, seedPopulation],
  );

  const loadRaw = useCallback(
    (raw: string, label: string) => {
      try {
        const parsed = parseMap(raw);
        bootWorld(parsed);
      } catch (err) {
        setError(
          `Échec import (${label}): ${err instanceof Error ? err.message : String(err)}`,
        );
        setPlaying(false);
      }
    },
    [bootWorld],
  );

  const loadFixture = useCallback(async () => {
    const response = await fetch(`${import.meta.env.BASE_URL}fixtures/sample-small.map`);
    if (!response.ok) {
      setError(`Impossible de charger la fixture (${response.status})`);
      return;
    }
    const raw = await response.text();
    loadRaw(raw, "fixture");
  }, [loadRaw]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const session = await loadSession();
      if (cancelled) return;
      if (session) {
        bootWorld(
          session.world,
          session.agents,
          session.follow,
          session.rngState,
          session.roster,
        );
        if (session.checkpoints.length > 0) {
          ringRef.current.hydrate(session.checkpoints);
          setSnapVersion((v) => v + 1);
        }
        applyPrefs(session.prefs);
        setBooted(true);
        return;
      }
      await loadFixture();
      if (!cancelled) setBooted(true);
    })();
    return () => {
      cancelled = true;
    };
  }, [applyPrefs, bootWorld, loadFixture]);

  useEffect(() => {
    if (!booted || !world) return;
    scheduleSave();
  }, [booted, world, agents, roster, follow, prefs, scheduleSave]);

  useEffect(() => {
    const onPageHide = () => flushSave();
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      flushSave();
    };
  }, [flushSave]);

  useEffect(() => {
    if (!playing) return;
    const intervalMs = Math.max(40, 1000 / speed);
    const id = window.setInterval(() => {
      advanceOnce();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [playing, speed, advanceOnce]);

  const onReset = useCallback(() => {
    if (!baseline) return;
    rngRef.current = createRng(`${baseline.meta.seed}|sim`);
    commitWorld(baseline);
    commitAgents(baselineAgents);
    commitRoster(baselineRoster);
    ringRef.current.clear();
    pushCheckpoint(baseline, baselineAgents);
    setPlaying(false);
    setFocus(null);
    setSelectedEventId(null);
    setInspectSelection(null);
    setFollow(clearFollow());
  }, [
    baseline,
    baselineAgents,
    baselineRoster,
    commitAgents,
    commitRoster,
    commitWorld,
    pushCheckpoint,
  ]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable) return;
      }
      if (event.code === "Space") {
        event.preventDefault();
        if (worldRef.current) setPlaying((p) => !p);
        return;
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        if (!playing) advanceOnce();
        return;
      }
      if (event.key === "r" || event.key === "R") {
        event.preventDefault();
        onReset();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advanceOnce, onReset, playing]);

  const onFile = async (file: File | null) => {
    if (!file) return;
    const raw = await file.text();
    loadRaw(raw, file.name);
  };

  const onSelectEvent = (event: SimEvent) => {
    const current = worldRef.current;
    if (!current) return;
    setSelectedEventId(event.id);
    focusTokenRef.current += 1;
    setFocus(resolveEventFocus(event, current, focusTokenRef.current));
  };

  const exportWorld = () => {
    if (!world) return;
    const blob = new Blob(
      [JSON.stringify({ world, agents }, null, 2)],
      { type: "application/json" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `world-year-${world.meta.year}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importWorldJson = async (file: File | null) => {
    if (!file) return;
    try {
      const raw = await file.text();
      const parsed = JSON.parse(raw) as World | { world: World; agents?: Person[] };
      const data = "world" in parsed && parsed.world ? parsed.world : (parsed as World);
      const importedAgents =
        "world" in parsed && Array.isArray(parsed.agents) ? parsed.agents : undefined;
      assertWorld(data);
      bootWorld(normalizeWorld(data), importedAgents);
    } catch (err) {
      setError(`Échec import JSON: ${err instanceof Error ? err.message : String(err)}`);
      setPlaying(false);
    }
  };

  const onSeekYear = (year: number) => {
    const mapSvg = baseline?.mapSvg ?? worldRef.current?.mapSvg ?? null;
    const restored = ringRef.current.restore(year, mapSvg);
    if (!restored) return;
    setPlaying(false);
    rngRef.current.setState(restored.rngState);
    ringRef.current.truncateAfter(year);
    setSnapVersion((v) => v + 1);
    commitWorld(restored.world);
    commitAgents(restored.agents);
    commitRoster(restored.roster);
    setFollow((prev) =>
      sanitizeFollow(prev, restored.world, restored.agents, restored.roster),
    );
    setFocus(null);
    setSelectedEventId(null);
  };

  const inspectData = useMemo(
    () =>
      world && inspectSelection
        ? buildInspect(world, inspectSelection, agents, roster)
        : null,
    [world, inspectSelection, agents, roster],
  );

  const lifePersonId =
    primaryFollowPersonId(follow) ??
    (inspectSelection?.kind === "person" ? inspectSelection.id : null);

  const burgChronicleId =
    follow.burgId ??
    (inspectSelection?.kind === "burg" ? inspectSelection.id : null);

  const life = useMemo(() => {
    if (!world || lifePersonId == null) return null;
    const person = agents.find((a) => a.id === lifePersonId);
    return person ? buildLifeChronicle(world, person, agents) : null;
  }, [world, agents, lifePersonId]);

  const burgChronicle = useMemo(() => {
    if (!world || burgChronicleId == null) return null;
    return buildBurgChronicle(world, burgChronicleId, agents, roster);
  }, [world, burgChronicleId, agents, roster]);

  const itinerary = useMemo(() => {
    if (!life || !world) return null;
    const stops = life.stops.flatMap((stop) => {
      const burg = world.burgs.find((b) => b.id === stop.burgId);
      if (!burg) return [];
      return [
        {
          x: burg.x,
          y: burg.y,
          label: stop.burgName,
          year: stop.year,
        },
      ];
    }).map((stop, index) => ({ ...stop, index: index + 1 }));
    return { points: life.path, stops };
  }, [life, world]);

  const filteredEvents = useMemo(
    () =>
      world
        ? filterEvents(world.events, {
            kind: kindFilter,
            selection: isFollowing(follow) ? null : inspectSelection,
            world,
            follow,
            agents,
          })
        : [],
    [world, kindFilter, inspectSelection, follow, agents],
  );

  const stats = useMemo(() => (world ? buildWorldStats(world) : null), [world]);

  const snapMin = useMemo(() => {
    void snapVersion;
    return ringRef.current.minYear();
  }, [snapVersion]);
  const snapMax = useMemo(() => {
    void snapVersion;
    return ringRef.current.maxYear();
  }, [snapVersion]);

  const followingInspect =
    (inspectSelection?.kind === "person" &&
      isFollowingPerson(follow, inspectSelection.id)) ||
    (inspectSelection?.kind === "burg" && follow.burgId === inspectSelection.id);

  const detailFocus =
    sideTab === "detail" &&
    Boolean(
      life ||
        burgChronicle ||
        (inspectData &&
          (inspectData.kind === "state" || inspectData.kind === "person")),
    );

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <h1>back-life</h1>
          <p>Import FMG · sim macro + vies · observer</p>
        </div>

        <div className="topbar-tools">
          <div className="chrome-group" role="group" aria-label="Transport">
            <TimeControls
              playing={playing}
              speed={speed}
              disabled={!world}
              onPlayPause={() => setPlaying((p) => !p)}
              onStep={advanceOnce}
              onReset={onReset}
              onSpeed={setSpeed}
            />
            <ReplayBar
              minYear={snapMin}
              maxYear={snapMax}
              currentYear={world?.meta.year ?? 0}
              disabled={!world}
              onSeek={onSeekYear}
            />
            <button
              type="button"
              className={pauseOnAlert ? "is-active" : undefined}
              aria-pressed={pauseOnAlert}
              disabled={!world}
              onClick={() => setPauseOnAlert((on) => !on)}
              title="Pause auto sur war / famine / plague / suivi"
            >
              Pause alertes
            </button>
          </div>

          <div className="chrome-group" role="group" aria-label="Calques">
            <button
              type="button"
              className={heatmapEnabled ? "is-active" : undefined}
              aria-pressed={heatmapEnabled}
              disabled={!world}
              onClick={() => setHeatmapEnabled((on) => !on)}
            >
              Population
            </button>
            <button
              type="button"
              className={driftEnabled && world?.mapSvg ? "is-active" : undefined}
              aria-pressed={driftEnabled && Boolean(world?.mapSvg)}
              disabled={!world?.mapSvg}
              title={world && !world.mapSvg ? "Disponible avec SVG FMG" : undefined}
              onClick={() => setDriftEnabled((on) => !on)}
            >
              Drift
            </button>
            <button
              type="button"
              className={glyphsEnabled && world?.mapSvg ? "is-active" : undefined}
              aria-pressed={glyphsEnabled && Boolean(world?.mapSvg)}
              disabled={!world?.mapSvg}
              title={world && !world.mapSvg ? "Disponible avec SVG FMG" : undefined}
              onClick={() => setGlyphsEnabled((on) => !on)}
            >
              Glyphs
            </button>
            <button
              type="button"
              className={routesEnabled ? "is-active" : undefined}
              aria-pressed={routesEnabled}
              disabled={!world}
              title="Routes FMG / overlay"
              onClick={() => setRoutesEnabled((on) => !on)}
            >
              Routes
            </button>
            <button
              type="button"
              className={frontierEnabled ? "is-active" : undefined}
              aria-pressed={frontierEnabled}
              disabled={!world}
              title="Cellules war / border_shift de l’année"
              onClick={() => setFrontierEnabled((on) => !on)}
            >
              Frontières
            </button>
          </div>

          <details className="file-menu">
            <summary>Fichier</summary>
            <div className="file-menu-panel">
              <button type="button" onClick={() => void loadFixture()}>
                Fixture
              </button>
              <label className="file-btn">
                Importer .map
                <input
                  className="sr-only"
                  type="file"
                  accept=".map,text/plain"
                  onChange={(e) => {
                    void onFile(e.target.files?.[0] ?? null);
                    e.target.value = "";
                  }}
                />
              </label>
              <label className="file-btn">
                Importer .json
                <input
                  className="sr-only"
                  type="file"
                  accept="application/json,.json"
                  onChange={(e) => {
                    void importWorldJson(e.target.files?.[0] ?? null);
                    e.target.value = "";
                  }}
                />
              </label>
              <button type="button" disabled={!world} onClick={exportWorld}>
                Export JSON
              </button>
              <button
                type="button"
                className={theme === "papyrus" ? "is-active" : undefined}
                aria-pressed={theme === "papyrus"}
                onClick={() =>
                  setTheme((t) => (t === "dark" ? "papyrus" : "dark"))
                }
              >
                {theme === "papyrus" ? "Thème · papyrus" : "Thème · dark"}
              </button>
            </div>
          </details>
        </div>

        <div className="topbar-status">
          {world ? (
            <div className="meta">
              {world.meta.mapName} · an {world.meta.year} · FMG {world.meta.fmgVersion} ·{" "}
              {world.states.length} états · {world.burgs.length} burgs ·{" "}
              {agents.length} actives
              {roster.length > agents.length
                ? ` · +${roster.length - agents.length} monde`
                : ""}{" "}
              ({roster.length || HOT_TARGET} noms)
              {isFollowing(follow)
                ? ` · ${
                    followLabel(follow, {
                      personNames: new Map([
                        ...agents.map((a) => [a.id, a.name] as const),
                        ...roster.map((c) => [c.id, c.name] as const),
                      ]),
                      burgName: follow.burgId
                        ? world.burgs.find((b) => b.id === follow.burgId)?.name
                        : undefined,
                    }) ?? "suivi"
                  }`
                : ""}
            </div>
          ) : null}
          {stats ? <StatsStrip stats={stats} /> : null}
        </div>
      </header>

      {error ? <div className="error">{error}</div> : null}

      {world ? (
        <div
          className={
            detailFocus ? "layout layout-p1 is-detail-focus" : "layout layout-p1"
          }
        >
          <section className="map-panel">
            <div className="map-stack">
              <MapView
                world={world}
                agents={agents}
                follow={follow}
                focus={focus}
                itinerary={itinerary}
                heatmapEnabled={heatmapEnabled}
                driftEnabled={driftEnabled}
                glyphsEnabled={glyphsEnabled}
                routesEnabled={routesEnabled}
                frontierEnabled={frontierEnabled}
                onBurgSelect={selectBurg}
                onEventSelect={selectEventById}
              />
            </div>
            <div className="legend">
              {heatmapEnabled ? (
                <span className="heat-legend" title="Population urbaine (burgs)">
                  Population (burgs)
                  <span className="swatch heat-swatch heat-low" />
                  <span className="swatch heat-swatch heat-mid" />
                  <span className="swatch heat-swatch heat-high" />
                  faible → forte
                </span>
              ) : null}
              {world.states.map((state) => (
                <button
                  key={state.id}
                  type="button"
                  className="legend-state"
                  onClick={() => selectState(state.id)}
                >
                  <span className="swatch" style={{ background: state.color }} />
                  {state.name} (¤{Math.round(state.wealth)})
                </button>
              ))}
            </div>
          </section>
          <SideShell
            tab={sideTab}
            onTab={setSideTab}
            detailBadge={Boolean(
              life ||
                burgChronicle ||
                (inspectData && inspectSelection?.kind === "state"),
            )}
            detail={
              life && lifePersonId != null ? (
                <LifePanel
                  life={life}
                  following={isFollowingPerson(follow, lifePersonId)}
                  onSelectEvent={onSelectEvent}
                  onSelectBurg={selectBurg}
                  onSelectPerson={selectPerson}
                  onToggleFollow={() => toggleFollowPerson(lifePersonId)}
                  onClose={() => {
                    if (inspectSelection?.kind === "person") clearInspect();
                    else if (isFollowingPerson(follow, lifePersonId)) {
                      setFollow((prev) => togglePersonFollow(prev, lifePersonId));
                    }
                  }}
                />
              ) : burgChronicle && burgChronicleId != null ? (
                <BurgPanel
                  chronicle={burgChronicle}
                  following={follow.burgId === burgChronicleId}
                  onSelectEvent={onSelectEvent}
                  onSelectState={selectState}
                  onSelectPerson={selectPerson}
                  onToggleFollow={() => toggleFollowBurg(burgChronicleId)}
                  onClose={() => {
                    if (inspectSelection?.kind === "burg") clearInspect();
                    else if (follow.burgId === burgChronicleId) {
                      setFollow((prev) => toggleBurgFollow(prev, burgChronicleId));
                    }
                  }}
                />
              ) : inspectData &&
                (inspectData.kind === "state" || inspectData.kind === "person") ? (
                <InspectPanel
                  data={inspectData}
                  onClose={clearInspect}
                  onSelectEvent={onSelectEvent}
                  onSelectState={selectState}
                  onSelectBurg={selectBurg}
                  onSelectPerson={selectPerson}
                  following={Boolean(followingInspect)}
                  onFollow={
                    inspectData.kind === "person"
                      ? () => toggleFollowPerson(inspectData.person.id)
                      : undefined
                  }
                />
              ) : (
                <p className="side-empty">
                  Sélectionnez un burg sur la carte, un état dans la légende, ou une vie dans
                  l’onglet Vies.
                </p>
              )
            }
            lives={
              <CohortPanel
                agents={agents}
                rosterCount={roster.length}
                world={world}
                follow={follow}
                selectedPersonId={
                  inspectSelection?.kind === "person" ? inspectSelection.id : null
                }
                onSelectPerson={selectPerson}
                onFollowPerson={toggleFollowPerson}
                onClearFollow={() => setFollow(clearFollow())}
              />
            }
            journal={
              <EventJournal
                events={filteredEvents}
                selectedId={selectedEventId}
                kindFilter={kindFilter}
                inspectScoped={inspectSelection !== null || isFollowing(follow)}
                onKindFilter={setKindFilter}
                onSelect={onSelectEvent}
              />
            }
          />
        </div>
      ) : (
        <p className="empty">Chargement…</p>
      )}
    </div>
  );
}
