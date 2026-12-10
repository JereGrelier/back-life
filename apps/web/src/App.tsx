import { parseMap } from "@back-life/fmg-import";
import { createRng, type SimEvent, type World } from "@back-life/shared";
import { tick } from "@back-life/sim-core";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EventJournal } from "./EventJournal";
import { InspectPanel } from "./InspectPanel";
import { resolveEventFocus, type MapFocus } from "./eventFocus";
import {
  buildInspect,
  type InspectSelection,
} from "./inspect";
import { MapView } from "./MapView";
import { TimeControls, type Speed } from "./TimeControls";

export function App() {
  const [world, setWorld] = useState<World | null>(null);
  const [baseline, setBaseline] = useState<World | null>(null);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>(5);
  const [error, setError] = useState<string | null>(null);
  const [focus, setFocus] = useState<MapFocus | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [inspectSelection, setInspectSelection] = useState<InspectSelection | null>(null);
  const [heatmapEnabled, setHeatmapEnabled] = useState(true);
  const focusTokenRef = useRef(0);
  const rngRef = useRef(createRng("back-life"));
  const worldRef = useRef<World | null>(null);

  const commitWorld = useCallback((next: World | null) => {
    worldRef.current = next;
    setWorld(next);
  }, []);

  const advanceOnce = useCallback(() => {
    const current = worldRef.current;
    if (!current) return;
    // Tick outside setState so StrictMode cannot double-consume the RNG.
    commitWorld(tick(current, rngRef.current));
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
    void loadFixture();
  }, [loadFixture]);

  useEffect(() => {
    if (!playing) return;
    const intervalMs = Math.max(40, 1000 / speed);
    const id = window.setInterval(() => {
      advanceOnce();
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [playing, speed, advanceOnce]);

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
    const nextFocus = resolveEventFocus(event, current, focusTokenRef.current);
    setFocus(nextFocus);
  };

  const inspectData = useMemo(
    () => (world && inspectSelection ? buildInspect(world, inspectSelection) : null),
    [world, inspectSelection],
  );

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
        </div>
        {world ? (
          <div className="meta">
            {world.meta.mapName} · an {world.meta.year} · FMG {world.meta.fmgVersion} ·{" "}
            {world.states.length} états · {world.burgs.length} burgs
          </div>
        ) : null}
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
                onBurgSelect={selectBurg}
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
            events={world.events}
            selectedId={selectedEventId}
            onSelect={onSelectEvent}
          />
        </div>
      ) : (
        <p className="empty">Chargement…</p>
      )}
    </div>
  );
}
