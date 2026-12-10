import type { PathPoint, World } from "@back-life/shared";
import { useEffect, useMemo, useRef, useState } from "react";
import { buildBurgLabels } from "./burgLabels";
import type { MapFocus } from "./eventFocus";
import { buildFmgViewerHtml } from "./fmgViewerHtml";
import {
  burgOverlayRadius,
  buildHeatLayer,
  buildWorldDelta,
  cellOverlayRadius,
  emptyWorldDeltaState,
  heatFill,
  heatOpacity,
  type BurgDot,
  type BurgVisual,
  type EventFlash,
  type HeatDot,
  type OwnershipDot,
  type WorldDeltaMessage,
  type WorldDeltaState,
} from "./worldDelta";

export interface ItineraryStopMarker {
  readonly x: number;
  readonly y: number;
  readonly index: number;
  readonly label: string;
  readonly year: number;
}

export interface ItineraryOverlay {
  readonly points: readonly PathPoint[];
  readonly stops: readonly ItineraryStopMarker[];
}

interface PendingDelta {
  year: number;
  cellRadius: number;
  ownershipById: Map<number, OwnershipDot>;
  ownershipFull: boolean;
  burgs: readonly BurgDot[];
  flashes: EventFlash[];
  heat: readonly HeatDot[];
  burgVisuals: readonly BurgVisual[];
}

interface MapViewProps {
  world: World;
  focus: MapFocus | null;
  itinerary?: ItineraryOverlay | null;
  heatmapEnabled: boolean;
  driftEnabled: boolean;
  glyphsEnabled: boolean;
  onBurgSelect: (burgId: number | null) => void;
  onEventSelect: (eventId: string) => void;
}

export function MapView({
  world,
  focus,
  itinerary = null,
  heatmapEnabled,
  driftEnabled,
  glyphsEnabled,
  onBurgSelect,
  onEventSelect,
}: MapViewProps) {
  if (world.mapSvg) {
    return (
      <FmgSvgFrame
        mapSvg={world.mapSvg}
        title={world.meta.mapName}
        world={world}
        focus={focus}
        itinerary={itinerary}
        heatmapEnabled={heatmapEnabled}
        driftEnabled={driftEnabled}
        glyphsEnabled={glyphsEnabled}
        onBurgSelect={onBurgSelect}
        onEventSelect={onEventSelect}
      />
    );
  }
  return (
    <CellFallbackMap
      world={world}
      focus={focus}
      itinerary={itinerary}
      heatmapEnabled={heatmapEnabled}
      onBurgSelect={onBurgSelect}
      onEventSelect={onEventSelect}
    />
  );
}

function FmgSvgFrame({
  mapSvg,
  title,
  world,
  focus,
  itinerary,
  heatmapEnabled,
  driftEnabled,
  glyphsEnabled,
  onBurgSelect,
  onEventSelect,
}: {
  mapSvg: string;
  title: string;
  world: World;
  focus: MapFocus | null;
  itinerary: ItineraryOverlay | null;
  heatmapEnabled: boolean;
  driftEnabled: boolean;
  glyphsEnabled: boolean;
  onBurgSelect: (burgId: number | null) => void;
  onEventSelect: (eventId: string) => void;
}) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const readyRef = useRef(false);
  const deltaStateRef = useRef<WorldDeltaState>(emptyWorldDeltaState());
  const pendingDeltaRef = useRef<PendingDelta | null>(null);
  const rafRef = useRef<number | null>(null);

  const html = useMemo(
    () => buildFmgViewerHtml(mapSvg, title),
    [mapSvg, title],
  );

  const cancelRaf = () => {
    if (rafRef.current === null) return;
    window.cancelAnimationFrame(rafRef.current);
    rafRef.current = null;
  };

  const flushPendingDelta = () => {
    rafRef.current = null;
    if (!readyRef.current) return;
    const win = iframeRef.current?.contentWindow;
    const pending = pendingDeltaRef.current;
    if (!win || !pending) return;
    pendingDeltaRef.current = null;
    const message: WorldDeltaMessage = {
      type: "back-life-world-delta",
      year: pending.year,
      cellRadius: pending.cellRadius,
      ownership: [...pending.ownershipById.values()],
      ownershipFull: pending.ownershipFull,
      burgs: pending.burgs,
      flashes: pending.flashes,
      heat: pending.heat,
      burgVisuals: pending.burgVisuals,
    };
    win.postMessage(message, "*");
  };

  const scheduleFlush = () => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(flushPendingDelta);
  };

  const enqueueWorldDelta = (
    nextWorld: World,
    includeHeat: boolean,
    includeDrift: boolean,
    includeGlyphs: boolean,
  ) => {
    const { message, next } = buildWorldDelta(nextWorld, deltaStateRef.current, {
      ownershipMode: includeDrift ? "drift" : "none",
      includeBurgs: false,
      includeHeat,
      includeBurgVisuals: includeGlyphs,
    });
    deltaStateRef.current = next;
    const existing = pendingDeltaRef.current;
    if (!existing || message.ownershipFull) {
      pendingDeltaRef.current = {
        year: message.year,
        cellRadius: message.cellRadius,
        ownershipById: new Map(message.ownership.map((d) => [d.id, d])),
        ownershipFull: message.ownershipFull,
        burgs: message.burgs,
        flashes: [...message.flashes],
        heat: message.heat,
        burgVisuals: message.burgVisuals,
      };
    } else {
      for (const dot of message.ownership) {
        existing.ownershipById.set(dot.id, dot);
      }
      pendingDeltaRef.current = {
        year: message.year,
        cellRadius: message.cellRadius,
        ownershipById: existing.ownershipById,
        ownershipFull: existing.ownershipFull,
        burgs: message.burgs,
        flashes: [...existing.flashes, ...message.flashes],
        heat: message.heat,
        burgVisuals: message.burgVisuals,
      };
    }
    if (readyRef.current) scheduleFlush();
  };

  useEffect(() => {
    readyRef.current = false;
    setReady(false);
    cancelRaf();
    pendingDeltaRef.current = null;
    deltaStateRef.current = emptyWorldDeltaState();
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    setSrc(url);
    return () => {
      cancelRaf();
      pendingDeltaRef.current = null;
      URL.revokeObjectURL(url);
    };
  }, [html]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== iframeRef.current?.contentWindow) return;
      if (event.data?.type === "back-life-map-ready") {
        readyRef.current = true;
        setReady(true);
        scheduleFlush();
        return;
      }
      if (event.data?.type === "back-life-burg-click") {
        const id = event.data.id;
        onBurgSelect(typeof id === "number" && id > 0 ? id : null);
        return;
      }
      if (event.data?.type === "back-life-event-click") {
        const id = event.data.id;
        if (typeof id === "string" && id.length > 0) onEventSelect(id);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onBurgSelect, onEventSelect]);

  useEffect(() => {
    if (!ready) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    if (focus) {
      win.postMessage(
        {
          type: "back-life-focus",
          x: focus.x,
          y: focus.y,
          label: focus.label,
          token: focus.token,
        },
        "*",
      );
    } else {
      win.postMessage({ type: "back-life-focus-clear" }, "*");
    }
  }, [focus, ready]);

  useEffect(() => {
    if (!ready) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    if (
      itinerary &&
      (itinerary.points.length > 0 || itinerary.stops.length > 0)
    ) {
      win.postMessage(
        {
          type: "back-life-itinerary",
          points: itinerary.points,
          stops: itinerary.stops,
        },
        "*",
      );
    } else {
      win.postMessage({ type: "back-life-itinerary-clear" }, "*");
    }
  }, [itinerary, ready]);

  useEffect(() => {
    enqueueWorldDelta(world, heatmapEnabled, driftEnabled, glyphsEnabled);
  }, [world, heatmapEnabled, driftEnabled, glyphsEnabled]);

  useEffect(() => {
    if (!ready) return;
    iframeRef.current?.contentWindow?.postMessage(
      { type: "back-life-heat-toggle", on: heatmapEnabled },
      "*",
    );
  }, [heatmapEnabled, ready]);

  useEffect(() => {
    if (!ready) return;
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    // Names/coords are stable for a map; skip per-tick resends during Play.
    win.postMessage(
      {
        type: "back-life-burg-labels",
        labels: buildBurgLabels(world),
        populationRate: world.meta.populationRate,
      },
      "*",
    );
  }, [ready, world.meta.seed, world.meta.populationRate]);

  return (
    <div className="map-frame map-frame-iframe">
      {src ? (
        <iframe
          ref={iframeRef}
          title={`Carte ${title}`}
          src={src}
          className="map-iframe"
        />
      ) : (
        <p className="empty">Préparation de la carte…</p>
      )}
    </div>
  );
}

function CellFallbackMap({
  world,
  focus,
  itinerary,
  heatmapEnabled,
  onBurgSelect,
  onEventSelect,
}: {
  world: World;
  focus: MapFocus | null;
  itinerary: ItineraryOverlay | null;
  heatmapEnabled: boolean;
  onBurgSelect: (burgId: number | null) => void;
  onEventSelect: (eventId: string) => void;
}) {
  const { graphWidth: width, graphHeight: height } = world.meta;
  const stateColor = new Map(world.states.map((s) => [s.id, s.color]));
  const cellRadius = cellOverlayRadius(width, height, world.cells.length);
  const flashes = useFallbackFlashes(world);
  const heat = heatmapEnabled ? buildHeatLayer(world) : [];

  return (
    <div className="map-frame">
      <p className="map-fallback-note">
        Pas de SVG FMG dans ce fichier — vue cells de secours.
      </p>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={world.meta.mapName}
        onClick={() => onBurgSelect(null)}
      >
        <rect x={0} y={0} width={width} height={height} fill="#3d5a73" />
        {world.cells.map((cell) => (
          <circle
            key={`biome-${cell.id}`}
            cx={cell.x}
            cy={cell.y}
            r={cellRadius}
            fill={cell.biomeColor}
            opacity={cell.habitability <= 0 ? 0.85 : 1}
          />
        ))}
        {heat.map((h) => (
          <circle
            key={`heat-${h.id}`}
            cx={h.x}
            cy={h.y}
            r={cellRadius * 0.85}
            fill={heatFill(h.t)}
            opacity={heatOpacity(h.t)}
          />
        ))}
        {world.cells
          .filter((cell) => cell.stateId > 0)
          .map((cell) => (
            <circle
              key={`state-${cell.id}`}
              cx={cell.x}
              cy={cell.y}
              r={cellRadius * 0.92}
              fill={stateColor.get(cell.stateId) ?? "#888"}
              opacity={0.32}
            />
          ))}
        {world.burgs.map((burg) => {
          const color = stateColor.get(burg.stateId) ?? "#666";
          const r = burgOverlayRadius(burg.population, burg.capital);
          return (
            <g
              key={burg.id}
              style={{ cursor: "pointer" }}
              onClick={(e) => {
                e.stopPropagation();
                onBurgSelect(burg.id);
              }}
            >
              <circle
                cx={burg.x}
                cy={burg.y}
                r={r}
                fill={color}
                stroke="#1c1914"
                strokeWidth={burg.capital ? 1.8 : 1.2}
              />
              <text
                x={burg.x}
                y={burg.y - r - 4}
                textAnchor="middle"
                fontSize={10}
                fill="#1c1914"
                stroke="#f5f0e6"
                strokeWidth={3}
                paintOrder="stroke"
              >
                {burg.name}
              </text>
            </g>
          );
        })}
        {flashes.map((flash, i) => (
          <FallbackFlash
            key={`${flash.eventId}-${i}`}
            flash={flash}
            onSelect={() => onEventSelect(flash.eventId)}
          />
        ))}
        {itinerary && itinerary.points.length >= 2 ? (
          <path
            d={itinerary.points
              .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
              .join(" ")}
            fill="none"
            stroke="#5eb8c7"
            strokeWidth={2.2}
            strokeDasharray="7 5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}
        {itinerary?.stops.map((stop, i, arr) => {
          const prev = i > 0 ? arr[i - 1] : null;
          const isCurrent = i === arr.length - 1;
          const angle =
            prev != null
              ? (Math.atan2(stop.y - prev.y, stop.x - prev.x) * 180) / Math.PI
              : 0;
          return (
            <g key={`stop-${stop.index}-${i}`}>
              {prev != null && Math.hypot(stop.x - prev.x, stop.y - prev.y) >= 12 ? (
                <path
                  d="M -5,-3.5 L 5,0 L -5,3.5 Z"
                  fill="#5eb8c7"
                  stroke="#e8eef4"
                  strokeWidth={0.8}
                  transform={`translate(${(prev.x + stop.x) / 2}, ${(prev.y + stop.y) / 2}) rotate(${angle})`}
                />
              ) : null}
              <circle
                cx={stop.x}
                cy={stop.y}
                r={i === 0 || isCurrent ? 8 : 7}
                fill={isCurrent ? "#5eb8c7" : "#1e2d3d"}
                stroke="#5eb8c7"
                strokeWidth={1.6}
              />
              <text
                x={stop.x}
                y={stop.y + 0.5}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={9}
                fontWeight={700}
                fill={isCurrent ? "#121a24" : "#5eb8c7"}
              >
                {stop.index}
              </text>
              <text
                x={stop.x}
                y={stop.y - 12}
                textAnchor="middle"
                fontSize={9}
                fill="#1c1914"
                stroke="#f5f0e6"
                strokeWidth={3}
                paintOrder="stroke"
              >
                {stop.index}. {stop.label}
                {Number.isFinite(stop.year) ? ` · an ${stop.year}` : ""}
              </text>
            </g>
          );
        })}
        {focus ? (
          <g transform={`translate(${focus.x}, ${focus.y})`}>
            <circle r={18} fill="none" stroke="#f0c24b" strokeWidth={3} />
            <circle r={5} fill="#f0c24b" stroke="#1c1914" strokeWidth={1.5} />
          </g>
        ) : null}
      </svg>
    </div>
  );
}

const FALLBACK_FLASH_COLORS: Record<EventFlash["kind"], string> = {
  war: "#d94a3c",
  border_shift: "#f0c24b",
  boom: "#3cb371",
  decline: "#8b5a2b",
  plague: "#6b3fa0",
};

function useFallbackFlashes(world: World): EventFlash[] {
  const [flashes, setFlashes] = useState<EventFlash[]>([]);
  const prevRef = useRef(emptyWorldDeltaState());

  useEffect(() => {
    const { message, next } = buildWorldDelta(world, prevRef.current);
    prevRef.current = next;
    if (message.flashes.length === 0) return;
    setFlashes([...message.flashes]);
    const id = window.setTimeout(() => setFlashes([]), 900);
    return () => window.clearTimeout(id);
  }, [world]);

  return flashes;
}

function FallbackFlash({
  flash,
  onSelect,
}: {
  flash: EventFlash;
  onSelect: () => void;
}) {
  return (
    <g
      transform={`translate(${flash.x}, ${flash.y})`}
      style={{ cursor: "pointer" }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect();
      }}
    >
      <circle r={28} fill="transparent" />
      <circle
        r={22}
        fill="none"
        stroke={FALLBACK_FLASH_COLORS[flash.kind]}
        strokeWidth={3}
        opacity={0.75}
      >
        <animate attributeName="r" from="10" to="34" dur="0.85s" fill="freeze" />
        <animate attributeName="opacity" from="0.85" to="0" dur="0.85s" fill="freeze" />
      </circle>
    </g>
  );
}
