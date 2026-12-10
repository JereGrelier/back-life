import { parseMap } from "@back-life/fmg-import";
import { assertWorld, createRng, type SimEvent, type World } from "@back-life/shared";
import { tick } from "@back-life/sim-core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EventJournal } from "./EventJournal";
import { filterEvents, type KindFilter } from "./filterEvents";
import { InspectPanel } from "./InspectPanel";
import { resolveEventFocus, type MapFocus } from "./eventFocus";
import {
  buildInspect,
  type InspectSelection,
} from "./inspect";
import { MapView } from "./MapView";
import {
  DEFAULT_PREFS,
  loadSession,
  saveSession,
  type SessionPrefs,
} from "./sessionPersist";
import { StatsStrip } from "./StatsStrip";
import { TimeControls, type Speed } from "./TimeControls";
import { buildWorldStats } from "./worldStats";

const ALERT_KINDS = new Set(["war", "famine", "plague"]);

export function App() {
  const [world, setWorld] = useState<World | null>(null);
  const [baseline, setBaseline] = useState<World | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(DEFAULT_PREFS.speed);
  const [error, setError] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [inspectSelection, setInspectSelection] = useState<InspectSelection | null>(null);
  const [heatmapEnabled, setHeatmapEnabled] = useState(DEFAULT_PREFS.heatmapEnabled);
  const [driftEnabled, setDriftEnabled] = useState(DEFAULT_PREFS.driftEnabled);
  const [glyphsEnabled, setGlyphsEnabled] = useState(DEFAULT_PREFS.glyphsEnabled);
  const [pauseOnAlert, setPauseOnAlert] = useState(DEFAULT_PREFS.pauseOnAlert);
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [booted, setBooted] = useState(false);
  const focusTokenRef = useRef(0);
  const rngRef = useRef(createRng("back-life"));
  const worldRef = useRef<World | null>(null);
  const pauseOnAlertRef = useRef(pauseOnAlert);
  const saveTimerRef = useRef<number | null>(null);

  pauseOnAlertRef.current = pauseOnAlert;

  const commitWorld = useCallback((next: World | null) => {
    worldRef.current = next;
    setWorld(next);
  }, []);

  const prefs: SessionPrefs = useMemo(
    () => ({
      heatmapEnabled,
      driftEnabled,
      glyphsEnabled,
      pauseOnAlert,
      speed,
    }),
    [heatmapEnabled, driftEnabled, glyphsEnabled, pauseOnAlert, speed],
  );

  const prefsRef = useRef(prefs);
  prefsRef.current = prefs;

  const flushSave = useCallback(() => {
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    const current = worldRef.current;
    if (!current) return;
    saveSession({ world: current, prefs: prefsRef.current });
  }, []);

  const scheduleSave = useCallback(
    (nextWorld: World | null, nextPrefs: SessionPrefs) => {
      if (!nextWorld) return;
      if (saveTimerRef.current !== null) window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = window.setTimeout(() => {
        saveSession({ world: nextWorld, prefs: nextPrefs });
      }, 400);
    },
    [],
  );

  const selectEventById = useCallback((eventId: string) => {
    const current = worldRef.current;
    if (!current) return;
    const event = current.events.find((e) => e.id === eventId);
    if (!event) return;
    // Ensure the entry is visible in the journal list.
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
    // Tick outside setState so StrictMode cannot double-consume the RNG.
    const next = tick(current, rngRef.current);
    commitWorld(next);
    if (pauseOnAlertRef.current) {
      const fresh = next.events.slice(prevLen);
      const alert = fresh.find((e) => ALERT_KINDS.has(e.kind));
      if (alert) {
        setPlaying(false);
        setKindFilter("all");
        setInspectSelection(null);
        setSelectedEventId(alert.id);
        focusTokenRef.current += 1;
        setFocus(resolveEventFocus(alert, next, focusTokenRef.current));
      }
    }
  }, [commitWorld]);

  const clearInspect = useCallback(() => {
    setInspectSelection(null);
    setFocus(null);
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
    },
    [clearInspect, focusOnPoint],
  );

  const selectState = useCallback(
    (stateId: number) => {
      const current = worldRef.current;
      const state = current?.states.find((s) => s.id === stateId);
      if (!state || !current) return;
      setInspectSelection({ kind: "state", id: stateId });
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
    [focusOnPoint],
  );

  const applyPrefs = useCallback((next: SessionPrefs) => {
    setHeatmapEnabled(next.heatmapEnabled);
    setDriftEnabled(next.driftEnabled);
    setGlyphsEnabled(next.glyphsEnabled);
    setPauseOnAlert(next.pauseOnAlert);
    setSpeed(next.speed);
  }, []);

  const loadRaw = useCallback(
    (raw: string, label: string) => {
      try {
        const parsed = parseMap(raw, { seed: "back-life" });
        rngRef.current = createRng(parsed.meta.seed);
        commitWorld(parsed);
        setBaseline(parsed);
        setPlaying(false);
        setFocus(null);
        setSelectedEventId(null);
        setInspectSelection(null);
        setError(null);
      } catch (err) {
        setError(
          `Échec import (${label}): ${err instanceof Error ? err.message : String(err)}`,
        );
        setPlaying(false);
      }
    },
    [commitWorld],
  );

  const loadFixture = useCallback(async () => {
    const response = await fetch("/fixtures/sample-small.map");
    if (!response.ok) {
      setError(`Impossible de charger la fixture (${response.status})`);
      return;
    }
    const raw = await response.text();
    loadRaw(raw, "fixture");
  }, [loadRaw]);

  useEffect(() => {
    const session = loadSession();
    if (session) {
      // Future ticks diverge from original seed stream — OK for POC restore.
      rngRef.current = createRng(session.world.meta.seed);
      commitWorld(session.world);
      setBaseline(session.world);
      applyPrefs(session.prefs);
      setBooted(true);
      return;
    }
    void loadFixture().finally(() => setBooted(true));
  }, [applyPrefs, commitWorld, loadFixture]);

  useEffect(() => {
    if (!booted || !world) return;
    scheduleSave(world, prefs);
  }, [booted, world, prefs, scheduleSave]);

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
        if (!baseline) return;
        rngRef.current = createRng(baseline.meta.seed);
        commitWorld(baseline);
        setPlaying(false);
        setFocus(null);
        setSelectedEventId(null);
        setInspectSelection(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [advanceOnce, baseline, commitWorld, playing]);

  const onFile = async (file: File | null) => {
    if (!file) return;
    const raw = await file.text();
    loadRaw(raw, file.name);
  };

  const onReset = () => {
    if (!baseline) return;
    rngRef.current = createRng(baseline.meta.seed);
    commitWorld(baseline);
    setPlaying(false);
    setFocus(null);
    setSelectedEventId(null);
    setInspectSelection(null);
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
    const blob = new Blob([JSON.stringify(world, null, 2)], { type: "application/json" });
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
      const data = JSON.parse(raw) as World;
      assertWorld(data);
      const normalized: World = {
        ...data,
        cultures: data.cultures ?? [],
        cells: data.cells.map((c) =>
          typeof c.cultureId === "number" ? c : { ...c, cultureId: 0 },
        ),
        events: data.events.map((e) =>
          typeof e.body === "string" ? e : { ...e, body: "" },
        ),
      };
      // Restore state as-is; RNG reseeded — future timeline may diverge from original run.
      rngRef.current = createRng(normalized.meta.seed);
      commitWorld(normalized);
      setBaseline(normalized);
      setPlaying(false);
      setFocus(null);
      setSelectedEventId(null);
      setInspectSelection(null);
      setError(null);
    } catch (err) {
      setError(`Échec import JSON: ${err instanceof Error ? err.message : String(err)}`);
      setPlaying(false);
    }
  };

  const inspectData = useMemo(
    () => (world && inspectSelection ? buildInspect(world, inspectSelection) : null),
    [world, inspectSelection],
  );

  const filteredEvents = useMemo(
    () =>
      world
        ? filterEvents(world.events, {
            kind: kindFilter,
            selection: inspectSelection,
            world,
          })
        : [],
    [world, kindFilter, inspectSelection],
  );

  const stats = useMemo(() => (world ? buildWorldStats(world) : null), [world]);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <h1>back-life</h1>
          <p>Import FMG · sim macro annuelle · observer</p>
        </div>
        <div className="controls">
          <button type="button" onClick={() => void loadFixture()}>
            Fixture
          </button>
          <label>
            <span className="meta">.map</span>{" "}
            <input
              type="file"
              accept=".map,text/plain"
              onChange={(e) => void onFile(e.target.files?.[0] ?? null)}
            />
          </label>
          <button type="button" disabled={!world} onClick={exportWorld}>
            Export JSON
          </button>
          <label>
            <span className="meta">.json</span>{" "}
            <input
              type="file"
              accept="application/json,.json"
              onChange={(e) => void importWorldJson(e.target.files?.[0] ?? null)}
            />
          </label>
          <TimeControls
            playing={playing}
            speed={speed}
            disabled={!world}
            onPlayPause={() => setPlaying((p) => !p)}
            onStep={advanceOnce}
            onReset={onReset}
            onSpeed={setSpeed}
          />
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
            className={driftEnabled ? "is-active" : undefined}
            aria-pressed={driftEnabled}
            disabled={!world?.mapSvg}
            title={world && !world.mapSvg ? "Disponible avec SVG FMG" : undefined}
            onClick={() => setDriftEnabled((on) => !on)}
          >
            Drift
          </button>
          <button
            type="button"
            className={glyphsEnabled ? "is-active" : undefined}
            aria-pressed={glyphsEnabled}
            disabled={!world?.mapSvg}
            title={world && !world.mapSvg ? "Disponible avec SVG FMG" : undefined}
            onClick={() => setGlyphsEnabled((on) => !on)}
          >
            Glyphs
          </button>
          <button
            type="button"
            className={pauseOnAlert ? "is-active" : undefined}
            aria-pressed={pauseOnAlert}
            disabled={!world}
            onClick={() => setPauseOnAlert((on) => !on)}
            title="Pause auto sur war / famine / plague"
          >
            Pause alertes
          </button>
        </div>
        {world ? (
          <div className="meta">
            {world.meta.mapName} · an {world.meta.year} · FMG {world.meta.fmgVersion} ·{" "}
            {world.states.length} états · {world.burgs.length} burgs
          </div>
        ) : null}
        {stats ? <StatsStrip stats={stats} /> : null}
      </header>

      {error ? <div className="error">{error}</div> : null}

      {world ? (
        <div className="layout">
          <section className="map-panel">
            <div className="map-stack">
              <MapView
                world={world}
                focus={focus}
                heatmapEnabled={heatmapEnabled}
                driftEnabled={driftEnabled}
                glyphsEnabled={glyphsEnabled}
                onBurgSelect={selectBurg}
                onEventSelect={selectEventById}
              />
              {inspectData ? (
                <InspectPanel
                  data={inspectData}
                  onClose={clearInspect}
                  onSelectEvent={onSelectEvent}
                  onSelectState={selectState}
                  onSelectBurg={selectBurg}
                />
              ) : null}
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
          <EventJournal
            events={filteredEvents}
            selectedId={selectedEventId}
            kindFilter={kindFilter}
            inspectScoped={inspectSelection !== null}
            onKindFilter={setKindFilter}
            onSelect={onSelectEvent}
          />
        </div>
      ) : (
        <p className="empty">Chargement…</p>
      )}
    </div>
  );
}
