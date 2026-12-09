import { parseMap } from "@back-life/fmg-import";
import { createRng, type SimEvent, type World } from "@back-life/shared";
import { tick } from "@back-life/sim-core";
import { useCallback, useEffect, useRef, useState } from "react";
import { EventJournal } from "./EventJournal";
import { resolveEventFocus, type MapFocus } from "./eventFocus";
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
  };

  const onSelectEvent = (event: SimEvent) => {
    const current = worldRef.current;
    if (!current) return;
    setSelectedEventId(event.id);
    focusTokenRef.current += 1;
    const nextFocus = resolveEventFocus(event, current, focusTokenRef.current);
    setFocus(nextFocus);
  };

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
            <MapView world={world} focus={focus} />
            <div className="legend">
              {world.states.map((state) => (
                <span key={state.id}>
                  <span className="swatch" style={{ background: state.color }} />
                  {state.name} (¤{Math.round(state.wealth)})
                </span>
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
