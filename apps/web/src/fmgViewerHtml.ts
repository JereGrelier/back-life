import { allGlyphSymbolParts } from "./burgGlyph";
import { BURG_LABEL_TIER_MIN_ZOOM } from "./burgLabels";
import { FMG_DISPLAY_CSS } from "./fmgDisplayCss";

/** Build a standalone HTML document that pan/zooms an FMG SVG + live overlay. */
export function buildFmgViewerHtml(mapSvg: string, title: string): string {
  const tierMinZoom = JSON.stringify(BURG_LABEL_TIER_MIN_ZOOM);
  const glyphParts = JSON.stringify(allGlyphSymbolParts());
  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <style>
    html, body {
      margin: 0;
      height: 100%;
      overflow: hidden;
      /* Match FMG oceanBase default so letterboxing blends in. */
      background: #466eab;
      font-family: Georgia, serif;
      color: #f3efe6;
    }
    #bar {
      position: absolute;
      z-index: 2;
      left: 0.6rem;
      top: 0.6rem;
      display: flex;
      gap: 0.35rem;
      pointer-events: none;
    }
    #bar span, #bar button {
      pointer-events: auto;
      background: rgba(20, 24, 30, 0.72);
      border: 1px solid rgba(255,255,255,0.18);
      color: inherit;
      border-radius: 4px;
      padding: 0.25rem 0.5rem;
      font: inherit;
      font-size: 12px;
    }
    #bar button { cursor: pointer; }
    #vp {
      width: 100%;
      height: 100%;
      overflow: hidden;
      cursor: grab;
      touch-action: none;
    }
    #vp.drag { cursor: grabbing; }
    #stage {
      width: 100%;
      height: 100%;
    }
    #stage svg {
      display: block;
      width: 100%;
      height: 100%;
      max-width: none;
      background: transparent;
    }
    /* FMG layer masks / fill-rules (not embedded in the .map SVG). */
    ${FMG_DISPLAY_CSS}

    /* Progressive labels come from our overlay; hide FMG's static #labels. */
    #labels {
      display: none !important;
    }
    /* Hide FMG atlas markers only after our glyphs are painted. */
    #burgIcons.backlife-glyphs-on {
      display: none !important;
    }
    #backlife-overlay .burg-glyph {
      stroke-linejoin: round;
      opacity: 0.96;
    }
    #backlife-overlay .burg-glyph.palace {
      stroke-width: 0.16;
    }

    #backlife-overlay,
    #backlife-focus,
    #backlife-flash,
    #backlife-heat,
    #backlife-labels,
    #backlife-itinerary,
    #backlife-routes,
    #backlife-frontier,
    #backlife-cohort,
    #backlife-badges {
      pointer-events: none;
    }
    #backlife-routes .route {
      fill: none;
      stroke: #e8eef4;
      stroke-width: 1.4;
      stroke-linecap: round;
      stroke-linejoin: round;
      opacity: 0.55;
    }
    #backlife-routes .route.roads { stroke: #d4a35c; opacity: 0.7; }
    #backlife-routes .route.trails { stroke: #9aabbc; stroke-dasharray: 4 3; opacity: 0.55; }
    #backlife-routes .route.searoutes { stroke: #5eb8c7; stroke-dasharray: 6 4; opacity: 0.6; }
    #backlife-frontier .frontier {
      fill: #d94a3c;
      fill-opacity: 0.28;
      stroke: #f0c24b;
      stroke-width: 1.6;
      stroke-dasharray: 3 2;
    }
    #backlife-cohort .cohort-pin {
      fill: #1e2d3d;
      stroke: #5eb8c7;
      stroke-width: 1.6;
    }
    #backlife-cohort .cohort-pin.followed {
      fill: #7cbc6e;
      stroke: #e8eef4;
    }
    #backlife-cohort .cohort-count {
      font-family: "IBM Plex Sans", system-ui, sans-serif;
      font-size: 8px;
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: central;
      fill: #e8eef4;
      pointer-events: none;
    }
    #backlife-cohort .cohort-count.followed { fill: #121a24; }
    #backlife-badges .badge-port {
      fill: #5eb8c7;
      stroke: #121a24;
      stroke-width: 0.8;
    }
    #backlife-badges .badge-fort {
      fill: #d4a35c;
      stroke: #121a24;
      stroke-width: 0.8;
    }
    #backlife-itinerary .life-path {
      fill: none;
      stroke: #5eb8c7;
      stroke-width: 2.4;
      stroke-linecap: round;
      stroke-linejoin: round;
      stroke-dasharray: 7 5;
      opacity: 0.92;
    }
    #backlife-itinerary .life-stop {
      fill: #1e2d3d;
      stroke: #5eb8c7;
      stroke-width: 1.7;
    }
    #backlife-itinerary .life-stop.start {
      fill: #243447;
    }
    #backlife-itinerary .life-stop.current {
      fill: #5eb8c7;
      stroke: #e8eef4;
    }
    #backlife-itinerary .life-stop-index {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 9px;
      font-weight: 700;
      text-anchor: middle;
      dominant-baseline: central;
      fill: #5eb8c7;
      pointer-events: none;
    }
    #backlife-itinerary .life-stop-index.current {
      fill: #121a24;
    }
    #backlife-itinerary .life-stop-label {
      font-family: Georgia, "Times New Roman", serif;
      font-size: 9px;
      text-anchor: middle;
      fill: #1c1914;
      stroke: #f5f0e6;
      stroke-width: 3px;
      paint-order: stroke;
      pointer-events: none;
    }
    #backlife-itinerary .life-arrow {
      fill: #5eb8c7;
      stroke: #e8eef4;
      stroke-width: 0.8;
      opacity: 0.95;
    }
    #backlife-flash .flash-hit {
      pointer-events: auto;
      cursor: pointer;
    }
    #backlife-labels .burg-label {
      font-family: Georgia, "Times New Roman", serif;
      fill: #1c1914;
      stroke: #f5f0e6;
      stroke-width: 0.22em;
      paint-order: stroke;
      text-anchor: middle;
      opacity: 0.95;
      pointer-events: none;
    }
    #backlife-labels .burg-label.capital {
      font-weight: 700;
      font-size: 1.18em;
    }
    #backlife-heat {
      opacity: 0.9;
    }
    #backlife-heat .heat {
      stroke: none;
    }
    #backlife-overlay .own {
      opacity: 0.72;
      stroke: #1c1914;
      stroke-width: 1.4;
      stroke-dasharray: 3 2;
    }
    #backlife-overlay .burg {
      stroke: #1c1914;
      stroke-width: 1.1;
      opacity: 0.92;
    }
    #backlife-focus .ring {
      fill: none;
      stroke: #f0c24b;
      stroke-width: 3;
      opacity: 0.95;
    }
    #backlife-focus .dot {
      fill: #f0c24b;
      stroke: #1c1914;
      stroke-width: 1.5;
    }
    #backlife-focus .pulse {
      fill: none;
      stroke: #f0c24b;
      stroke-width: 2;
      opacity: 0;
    }
  </style>
</head>
<body>
  <div id="bar">
    <span>Molette : zoom · Clic : fiche · Glisser : pan</span>
    <button type="button" id="reset">Reset vue</button>
  </div>
  <div id="vp"><div id="stage">${mapSvg}</div></div>
  <script>
    const vp = document.getElementById("vp");
    const stage = document.getElementById("stage");
    const resetBtn = document.getElementById("reset");
    const svg = stage.querySelector("svg");
    const NS = "http://www.w3.org/2000/svg";

    // Camera: viewBox zoom (keeps SVG vectors sharp). zoom=1 → fitted map.
    let mapW = 1000;
    let mapH = 600;
    let zoom = 1;
    let cx = 500;
    let cy = 300;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let pointerStartX = 0;
    let pointerStartY = 0;
    let pointerMoved = false;
    let focusGroup = null;
    let overlayRoot = null;
    let itineraryLayer = null;
    let heatLayer = null;
    let ownershipLayer = null;
    let burgsLayer = null;
    let flashLayer = null;
    let labelsLayer = null;
    let routesLayer = null;
    let frontierLayer = null;
    let cohortLayer = null;
    let badgesLayer = null;
    let heatVisible = true;
    let routesVisible = false;
    let frontierVisible = true;
    let routePolylines = [];
    let frontierDots = [];
    let cohortPins = [];
    let burgBadges = [];
    let cellRadiusCache = 8;
    const BADGE_MIN_ZOOM = 3.2;
    let burgLabels = [];
    let populationRate = 1000;
    let labelNodes = [];
    let cameraRaf = 0;
    let cameraDirty = false;
    let hasGlyphs = false;
    let labelFont = 7;
    let glyphNodes = [];
    let lodKey = -1;
    let glyphDefsEl = null;
    const registeredGlyphs = new Set();
    const ownershipNodes = new Map();
    const TIER_MIN_ZOOM = ${tierMinZoom};
    const GLYPH_PARTS = ${glyphParts};
    const GLYPH_TIER_MIN = {
      palace: 1,
      keep: 2.5,
      citadel: 2.5,
      hall: 3.8,
      temple: 3.8,
      port: 3.8,
      walls: 3.8,
      house: 6.5,
      hut: 10,
      shanty: 10
    };
    const HEAT_MIN_ZOOM = 2.4;
    const MIN_ZOOM = 0.6;
    const MAX_ZOOM = 24;
    const CLICK_PX = 6;
    const HIT_PX = 18;
    const GLYPH_BASE = 3.2;

    const FLASH_COLORS = {
      war: "#d94a3c",
      border_shift: "#f0c24b",
      boom: "#3cb371",
      decline: "#8b5a2b",
      plague: "#6b3fa0",
      famine: "#c4843a",
      growth: "#5a9e6f",
      peace: "#6a8fd4",
      life: "#5eb8c7"
    };

    function readMapSize() {
      if (!svg) return { w: 1000, h: 600 };
      const vb = svg.viewBox && svg.viewBox.baseVal;
      if (vb && vb.width > 0 && vb.height > 0) return { w: vb.width, h: vb.height };
      const w = parseFloat(svg.getAttribute("width") || "0");
      const h = parseFloat(svg.getAttribute("height") || "0");
      if (w > 0 && h > 0) return { w, h };
      try {
        const box = svg.getBBox();
        if (box.width > 0 && box.height > 0) return { w: box.width, h: box.height };
      } catch (_) {}
      return { w: 1000, h: 600 };
    }

    (function initMapSize() {
      const size = readMapSize();
      mapW = size.w;
      mapH = size.h;
      cx = mapW / 2;
      cy = mapH / 2;
      labelFont = Math.max(5.5, Math.min(mapW, mapH) * 0.007);
      if (svg) {
        svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
        svg.removeAttribute("width");
        svg.removeAttribute("height");
      }
    })();

    function baseViewSize() {
      const pad = 24;
      const cw = Math.max(1, vp.clientWidth - pad * 2);
      const ch = Math.max(1, vp.clientHeight - pad * 2);
      const aspect = cw / ch;
      const mapAspect = mapW / mapH;
      if (mapAspect > aspect) return { w: mapW, h: mapW / aspect };
      return { w: mapH * aspect, h: mapH };
    }

    function viewSize() {
      const base = baseViewSize();
      const z = Math.max(MIN_ZOOM, zoom);
      return { w: base.w / z, h: base.h / z };
    }

    function applyCamera() {
      if (!svg) return;
      const { w: vw, h: vh } = viewSize();
      svg.setAttribute(
        "viewBox",
        (cx - vw / 2) + " " + (cy - vh / 2) + " " + vw + " " + vh
      );
      syncLod();
    }

    function apply() {
      cameraDirty = true;
      if (cameraRaf) return;
      cameraRaf = requestAnimationFrame(function () {
        cameraRaf = 0;
        if (!cameraDirty) return;
        cameraDirty = false;
        applyCamera();
      });
    }

    function applyNow() {
      cameraDirty = false;
      if (cameraRaf) {
        cancelAnimationFrame(cameraRaf);
        cameraRaf = 0;
      }
      applyCamera();
    }

    function screenToMap(sx, sy) {
      const { w: vw, h: vh } = viewSize();
      return {
        x: cx - vw / 2 + (sx / Math.max(1, vp.clientWidth)) * vw,
        y: cy - vh / 2 + (sy / Math.max(1, vp.clientHeight)) * vh
      };
    }

    function ensureLabelsLayer() {
      if (!svg) return null;
      if (!labelsLayer || !labelsLayer.isConnected) {
        labelsLayer = document.createElementNS(NS, "g");
        labelsLayer.setAttribute("id", "backlife-labels");
        labelsLayer.setAttribute("font-size", String(labelFont));
        svg.appendChild(labelsLayer);
      } else if (svg.lastChild !== labelsLayer) {
        // Keep labels above overlays without re-appending every frame.
        svg.appendChild(labelsLayer);
      }
      return labelsLayer;
    }

    function hideFmgCapitalLabels() {
      if (!svg) return;
      const group = svg.querySelector('#labels [data-group="capital"]');
      if (group) group.setAttribute("opacity", "0");
    }

    function rebuildLabelNodes() {
      const layer = ensureLabelsLayer();
      if (!layer) return;
      layer.innerHTML = "";
      labelNodes = [];
      for (let i = 0; i < burgLabels.length; i++) {
        const b = burgLabels[i];
        const min = Number(TIER_MIN_ZOOM[b.tier]) || Number(b.minScale) || TIER_MIN_ZOOM.hamlet;
        const name = document.createElementNS(NS, "text");
        name.setAttribute("class", "burg-label" + (b.capital ? " capital" : ""));
        name.setAttribute("x", String(b.x));
        name.setAttribute("y", String(b.y));
        name.setAttribute("dy", b.capital ? "-0.95em" : "-0.75em");
        name.textContent = b.name;
        name.style.display = "none";
        layer.appendChild(name);
        labelNodes.push({ el: name, min: min });
      }
      lodKey = -1;
      syncLod();
    }

    function lodZoomKey(z) {
      return (z >= TIER_MIN_ZOOM.capital ? 1 : 0)
        | (z >= TIER_MIN_ZOOM.major ? 2 : 0)
        | (z >= TIER_MIN_ZOOM.minor ? 4 : 0)
        | (z >= TIER_MIN_ZOOM.hamlet ? 8 : 0)
        | (z >= GLYPH_TIER_MIN.palace ? 16 : 0)
        | (z >= GLYPH_TIER_MIN.keep ? 32 : 0)
        | (z >= GLYPH_TIER_MIN.hall ? 64 : 0)
        | (z >= GLYPH_TIER_MIN.house ? 128 : 0)
        | (z >= GLYPH_TIER_MIN.hut ? 256 : 0)
        | (z >= HEAT_MIN_ZOOM ? 512 : 0)
        | (z >= BADGE_MIN_ZOOM ? 1024 : 0)
        | (z >= GLYPH_TIER_MIN.citadel ? 2048 : 0)
        | (z >= GLYPH_TIER_MIN.temple ? 4096 : 0)
        | (z >= GLYPH_TIER_MIN.port ? 8192 : 0)
        | (z >= GLYPH_TIER_MIN.walls ? 16384 : 0)
        | (z >= GLYPH_TIER_MIN.shanty ? 32768 : 0);
    }

    function syncLod() {
      const key = lodZoomKey(zoom);
      if (key === lodKey) return;
      lodKey = key;
      for (let i = 0; i < labelNodes.length; i++) {
        const n = labelNodes[i];
        n.el.style.display = zoom >= n.min ? "" : "none";
      }
      for (let i = 0; i < glyphNodes.length; i++) {
        const n = glyphNodes[i];
        n.el.style.display = zoom >= n.min ? "" : "none";
      }
      if (heatLayer) {
        heatLayer.style.display = heatVisible && zoom >= HEAT_MIN_ZOOM ? "" : "none";
      }
      if (badgesLayer) {
        badgesLayer.style.display = zoom >= BADGE_MIN_ZOOM ? "" : "none";
      }
    }

    function setBurgLabels(list, rate) {
      burgLabels = list || [];
      populationRate = Number(rate) > 0 ? Number(rate) : 1000;
      hideFmgCapitalLabels();
      rebuildLabelNodes();
    }

    function nearestBurgId(mapX, mapY, maxDist) {
      let bestId = 0;
      let bestD2 = maxDist * maxDist;
      for (let i = 0; i < burgLabels.length; i++) {
        const b = burgLabels[i];
        const dx = Number(b.x) - mapX;
        const dy = Number(b.y) - mapY;
        const d2 = dx * dx + dy * dy;
        if (d2 <= bestD2) {
          bestD2 = d2;
          bestId = Number(b.id) || 0;
        }
      }
      return bestId > 0 ? bestId : null;
    }

    function emitBurgClick(clientX, clientY) {
      const rect = vp.getBoundingClientRect();
      const mx = clientX - rect.left;
      const my = clientY - rect.top;
      const map = screenToMap(mx, my);
      const { w: vw } = viewSize();
      const maxDist = HIT_PX * (vw / Math.max(1, vp.clientWidth));
      const id = nearestBurgId(map.x, map.y, maxDist);
      if (id != null) {
        parent.postMessage({ type: "back-life-burg-click", id: id }, "*");
      } else {
        parent.postMessage({ type: "back-life-burg-click", id: null }, "*");
      }
    }

    function fit() {
      if (!svg) return;
      zoom = 1;
      cx = mapW / 2;
      cy = mapH / 2;
      applyNow();
    }

    function ensureFocusGroup() {
      if (!svg) return null;
      if (focusGroup && focusGroup.isConnected) return focusGroup;
      focusGroup = document.createElementNS(NS, "g");
      focusGroup.setAttribute("id", "backlife-focus");
      focusGroup.innerHTML =
        '<circle class="pulse" r="28"/>' +
        '<circle class="ring" r="16"/>' +
        '<circle class="dot" r="5"/>';
      svg.appendChild(focusGroup);
      return focusGroup;
    }

    function ensureOverlay() {
      if (!svg) return null;
      if (overlayRoot && overlayRoot.isConnected) return overlayRoot;
      overlayRoot = document.createElementNS(NS, "g");
      overlayRoot.setAttribute("id", "backlife-overlay");
      // z-order: heat → routes → frontier → ownership → burgs → badges → cohort → itinerary → flash
      heatLayer = document.createElementNS(NS, "g");
      heatLayer.setAttribute("id", "backlife-heat");
      routesLayer = document.createElementNS(NS, "g");
      routesLayer.setAttribute("id", "backlife-routes");
      frontierLayer = document.createElementNS(NS, "g");
      frontierLayer.setAttribute("id", "backlife-frontier");
      ownershipLayer = document.createElementNS(NS, "g");
      ownershipLayer.setAttribute("data-layer", "ownership");
      burgsLayer = document.createElementNS(NS, "g");
      burgsLayer.setAttribute("data-layer", "burgs");
      badgesLayer = document.createElementNS(NS, "g");
      badgesLayer.setAttribute("id", "backlife-badges");
      cohortLayer = document.createElementNS(NS, "g");
      cohortLayer.setAttribute("id", "backlife-cohort");
      flashLayer = document.createElementNS(NS, "g");
      flashLayer.setAttribute("id", "backlife-flash");
      itineraryLayer = document.createElementNS(NS, "g");
      itineraryLayer.setAttribute("id", "backlife-itinerary");
      overlayRoot.appendChild(heatLayer);
      overlayRoot.appendChild(routesLayer);
      overlayRoot.appendChild(frontierLayer);
      overlayRoot.appendChild(ownershipLayer);
      overlayRoot.appendChild(burgsLayer);
      overlayRoot.appendChild(badgesLayer);
      overlayRoot.appendChild(cohortLayer);
      overlayRoot.appendChild(itineraryLayer);
      overlayRoot.appendChild(flashLayer);
      svg.appendChild(overlayRoot);
      if (labelsLayer) svg.appendChild(labelsLayer);
      ownershipNodes.clear();
      return overlayRoot;
    }

    function heatFill(t) {
      const clamped = Math.min(1, Math.max(0, Number(t) || 0));
      const hue = 55 * (1 - clamped);
      return "hsl(" + hue + " 90% 50%)";
    }

    function heatOpacity(t) {
      const clamped = Math.min(1, Math.max(0, Number(t) || 0));
      return 0.12 + clamped * 0.33;
    }

    function applyHeat(heat, cellRadius) {
      ensureOverlay();
      heatLayer.innerHTML = "";
      heatLayer.style.display = heatVisible && zoom >= HEAT_MIN_ZOOM ? "" : "none";
      if (!heatVisible) return;
      // Burgs are point features — keep heat discs readable without a cell lattice.
      const r = Math.max(4, (Number(cellRadius) || 8) * 0.55);
      const list = heat || [];
      for (let i = 0; i < list.length; i++) {
        const h = list[i];
        const t = Number(h.t);
        if (!(t > 0)) continue;
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("class", "heat");
        c.setAttribute("cx", String(h.x));
        c.setAttribute("cy", String(h.y));
        c.setAttribute("r", String(r));
        c.setAttribute("fill", heatFill(t));
        c.setAttribute("fill-opacity", String(heatOpacity(t)));
        heatLayer.appendChild(c);
      }
    }

    function setHeatVisible(on) {
      heatVisible = !!on;
      if (!heatLayer) return;
      if (!heatVisible) {
        heatLayer.style.display = "none";
        heatLayer.innerHTML = "";
        return;
      }
      heatLayer.style.display = zoom >= HEAT_MIN_ZOOM ? "" : "none";
    }

    function focusOn(x, y) {
      if (!svg || !Number.isFinite(x) || !Number.isFinite(y)) return;
      const g = ensureFocusGroup();
      if (!g) return;
      g.setAttribute("transform", "translate(" + x + "," + y + ")");
      g.style.display = "block";

      zoom = Math.min(6, Math.max(zoom, 2.5));
      cx = x;
      cy = y;
      applyNow();

      const pulse = g.querySelector(".pulse");
      if (pulse) {
        pulse.animate(
          [
            { r: 14, opacity: 0.7 },
            { r: 42, opacity: 0 }
          ],
          { duration: 900, easing: "ease-out" }
        );
      }
    }

    function clearFocus() {
      if (!focusGroup) return;
      focusGroup.style.display = "none";
    }

    function applyItinerary(payload) {
      ensureOverlay();
      if (!itineraryLayer) return;
      itineraryLayer.innerHTML = "";
      const points = (payload && payload.points) || [];
      const stops = (payload && payload.stops) || [];
      if (!points.length && !stops.length) return;

      if (points.length >= 2) {
        const d = points
          .map(function (p, i) {
            const cmd = i === 0 ? "M" : "L";
            return cmd + " " + Number(p.x) + " " + Number(p.y);
          })
          .join(" ");
        const path = document.createElementNS(NS, "path");
        path.setAttribute("class", "life-path");
        path.setAttribute("d", d);
        itineraryLayer.appendChild(path);
      }

      // Direction chevrons between consecutive checkpoints.
      for (let i = 1; i < stops.length; i++) {
        const a = stops[i - 1];
        const b = stops[i];
        if (!Number.isFinite(a.x) || !Number.isFinite(a.y) || !Number.isFinite(b.x) || !Number.isFinite(b.y)) {
          continue;
        }
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const len = Math.hypot(dx, dy);
        if (len < 12) continue;
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
        const arrow = document.createElementNS(NS, "path");
        arrow.setAttribute("class", "life-arrow");
        arrow.setAttribute("d", "M -5,-3.5 L 5,0 L -5,3.5 Z");
        arrow.setAttribute(
          "transform",
          "translate(" + mx + "," + my + ") rotate(" + angle + ")",
        );
        itineraryLayer.appendChild(arrow);
      }

      for (let i = 0; i < stops.length; i++) {
        const s = stops[i];
        if (!Number.isFinite(s.x) || !Number.isFinite(s.y)) continue;
        const n = Number(s.index) > 0 ? Number(s.index) : i + 1;
        const isStart = i === 0;
        const isCurrent = i === stops.length - 1;
        const g = document.createElementNS(NS, "g");
        g.setAttribute("transform", "translate(" + s.x + "," + s.y + ")");

        const c = document.createElementNS(NS, "circle");
        c.setAttribute(
          "class",
          "life-stop" + (isCurrent ? " current" : isStart ? " start" : ""),
        );
        c.setAttribute("r", isStart || isCurrent ? "8" : "7");
        g.appendChild(c);

        const idx = document.createElementNS(NS, "text");
        idx.setAttribute("class", "life-stop-index" + (isCurrent ? " current" : ""));
        idx.setAttribute("y", "0.5");
        idx.textContent = String(n);
        g.appendChild(idx);

        const label = typeof s.label === "string" ? s.label.trim() : "";
        if (label) {
          const t = document.createElementNS(NS, "text");
          t.setAttribute("class", "life-stop-label");
          t.setAttribute("y", "-12");
          const year = Number.isFinite(s.year) ? " · an " + s.year : "";
          t.textContent = n + ". " + label + year;
          g.appendChild(t);
        }

        itineraryLayer.appendChild(g);
      }

      if (points.length >= 1) {
        let minX = points[0].x, maxX = points[0].x, minY = points[0].y, maxY = points[0].y;
        for (let i = 1; i < points.length; i++) {
          minX = Math.min(minX, points[i].x);
          maxX = Math.max(maxX, points[i].x);
          minY = Math.min(minY, points[i].y);
          maxY = Math.max(maxY, points[i].y);
        }
        const pad = Math.max(40, (maxX - minX) * 0.15, (maxY - minY) * 0.15);
        const midX = (minX + maxX) / 2;
        const midY = (minY + maxY) / 2;
        const span = Math.max(maxX - minX + pad * 2, maxY - minY + pad * 2, 80);
        const { w: vw, h: vh } = viewSize();
        zoom = Math.min(5, Math.max(1.2, Math.min(vw, vh) / span));
        cx = midX;
        cy = midY;
        applyNow();
      }
    }

    function upsertOwnership(dot, cellRadius) {
      let node = ownershipNodes.get(dot.id);
      if (dot.stateId <= 0) {
        if (node) {
          node.remove();
          ownershipNodes.delete(dot.id);
        }
        return;
      }
      if (!node) {
        node = document.createElementNS(NS, "circle");
        node.setAttribute("class", "own");
        node.setAttribute("data-id", String(dot.id));
        ownershipLayer.appendChild(node);
        ownershipNodes.set(dot.id, node);
      }
      node.setAttribute("cx", String(dot.x));
      node.setAttribute("cy", String(dot.y));
      node.setAttribute("r", String(cellRadius * 0.92));
      node.setAttribute("fill", dot.color);
    }

    function applyOwnership(data) {
      ensureOverlay();
      const cellRadius = Number(data.cellRadius) || 8;
      if (data.ownershipFull) {
        ownershipLayer.innerHTML = "";
        ownershipNodes.clear();
      }
      const list = data.ownership || [];
      for (let i = 0; i < list.length; i++) {
        upsertOwnership(list[i], cellRadius);
      }
    }

    function applyBurgs(burgs) {
      ensureOverlay();
      burgsLayer.innerHTML = "";
      const list = burgs || [];
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("class", "burg");
        c.setAttribute("cx", String(b.x));
        c.setAttribute("cy", String(b.y));
        c.setAttribute("r", String(b.r));
        c.setAttribute("fill", b.color);
        if (b.capital) c.setAttribute("stroke-width", "1.8");
        burgsLayer.appendChild(c);
      }
    }

    function flashAt(x, y, kind, eventId) {
      ensureOverlay();
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const color = FLASH_COLORS[kind] || "#f0c24b";
      const g = document.createElementNS(NS, "g");
      g.setAttribute("class", "flash-hit");
      if (eventId) g.setAttribute("data-event-id", String(eventId));
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", String(x));
      c.setAttribute("cy", String(y));
      c.setAttribute("r", "14");
      c.setAttribute("fill", color);
      c.setAttribute("fill-opacity", "0.35");
      c.setAttribute("stroke", color);
      c.setAttribute("stroke-width", "3");
      // Invisible hit pad while the pulse expands.
      const hit = document.createElementNS(NS, "circle");
      hit.setAttribute("cx", String(x));
      hit.setAttribute("cy", String(y));
      hit.setAttribute("r", "28");
      hit.setAttribute("fill", "transparent");
      g.appendChild(hit);
      g.appendChild(c);
      flashLayer.appendChild(g);
      g.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (!eventId) return;
        parent.postMessage({ type: "back-life-event-click", id: String(eventId) }, "*");
      });
      const anim = c.animate(
        [
          { r: 12, opacity: 0.95, fillOpacity: 0.45 },
          { r: 48, opacity: 0, fillOpacity: 0 }
        ],
        { duration: 1200, easing: "ease-out" }
      );
      anim.onfinish = function () { g.remove(); };
    }

    function setFmgIconsHidden(hidden) {
      if (!svg) return;
      const icons = svg.querySelector("#burgIcons");
      if (!icons) return;
      if (hidden) icons.classList.add("backlife-glyphs-on");
      else icons.classList.remove("backlife-glyphs-on");
    }

    function appendGlyphParts(parent, parts) {
      const list = parts || [];
      for (let i = 0; i < list.length; i++) {
        const part = list[i];
        if (part.tag === "path") {
          const el = document.createElementNS(NS, "path");
          el.setAttribute("d", part.d);
          if (part.outline) {
            el.setAttribute("fill", "none");
          } else {
            if (part.fill != null) el.setAttribute("fill", part.fill);
            el.setAttribute("stroke", "none");
          }
          if (part.opacity != null) el.setAttribute("opacity", String(part.opacity));
          parent.appendChild(el);
        } else if (part.tag === "rect") {
          const el = document.createElementNS(NS, "rect");
          el.setAttribute("x", String(part.x));
          el.setAttribute("y", String(part.y));
          el.setAttribute("width", String(part.width));
          el.setAttribute("height", String(part.height));
          if (part.fill != null) el.setAttribute("fill", part.fill);
          el.setAttribute("stroke", "none");
          if (part.opacity != null) el.setAttribute("opacity", String(part.opacity));
          parent.appendChild(el);
        }
      }
    }

    function ensureGlyphDefsRoot() {
      if (!svg) return null;
      if (glyphDefsEl && glyphDefsEl.isConnected) return glyphDefsEl;
      let defs = svg.querySelector("#backlife-glyph-defs");
      if (!defs) {
        defs = document.createElementNS(NS, "defs");
        defs.setAttribute("id", "backlife-glyph-defs");
        svg.insertBefore(defs, svg.firstChild);
      }
      glyphDefsEl = defs;
      return defs;
    }

    function ensureGlyphSymbol(keyKit) {
      if (!keyKit || registeredGlyphs.has(keyKit)) return keyKit;
      let parts = GLYPH_PARTS[keyKit];
      let id = keyKit;
      if (!parts) {
        const tier = String(keyKit).split("-")[0] || "hut";
        id = tier + "-generic";
        parts = GLYPH_PARTS[id];
        if (!parts || registeredGlyphs.has(id)) return id;
      }
      const defs = ensureGlyphDefsRoot();
      if (!defs) return id;
      const sym = document.createElementNS(NS, "symbol");
      sym.setAttribute("id", "bl-glyph-" + id);
      sym.setAttribute("overflow", "visible");
      appendGlyphParts(sym, parts);
      defs.appendChild(sym);
      registeredGlyphs.add(id);
      return id;
    }

    function applyBurgVisuals(visuals) {
      ensureOverlay();
      burgsLayer.innerHTML = "";
      glyphNodes = [];
      const list = visuals || [];
      hasGlyphs = list.length > 0;
      if (!hasGlyphs) {
        setFmgIconsHidden(false);
        return;
      }
      for (let i = 0; i < list.length; i++) {
        const v = list[i];
        const tier = v.tier || "hut";
        const kit = v.kit || "generic";
        const keyKit = ensureGlyphSymbol(tier + "-" + kit);
        const s = Math.max(0.2, Number(v.s) || 1);
        const min = Number(GLYPH_TIER_MIN[tier]) || GLYPH_TIER_MIN.hut;
        const u = document.createElementNS(NS, "use");
        u.setAttribute("href", "#bl-glyph-" + keyKit);
        u.setAttributeNS("http://www.w3.org/1999/xlink", "href", "#bl-glyph-" + keyKit);
        const heavy = tier === "palace" || tier === "citadel";
        u.setAttribute("class", "burg-glyph" + (heavy ? " palace" : ""));
        u.setAttribute(
          "transform",
          "translate(" + v.x + "," + v.y + ") scale(" + (GLYPH_BASE * s) + ")"
        );
        u.setAttribute("fill", "none");
        u.setAttribute("stroke", v.color || "#6b6358");
        u.setAttribute("stroke-width", heavy ? "0.11" : "0.08");
        u.setAttribute("stroke-linejoin", "round");
        u.setAttribute("stroke-linecap", "round");
        u.style.display = "none";
        burgsLayer.appendChild(u);
        glyphNodes.push({ el: u, min: min });
      }
      setFmgIconsHidden(true);
      lodKey = -1;
      syncLod();
    }

    function applyRoutes() {
      ensureOverlay();
      if (!routesLayer) return;
      routesLayer.innerHTML = "";
      routesLayer.style.display = routesVisible ? "" : "none";
      if (svg) {
        if (routesVisible) svg.classList.add("backlife-routes-on");
        else svg.classList.remove("backlife-routes-on");
      }
      if (!routesVisible) return;
      const list = routePolylines || [];
      for (let i = 0; i < list.length; i++) {
        const r = list[i];
        const pts = r.points || [];
        if (pts.length < 2) continue;
        let d = "M " + pts[0].x + " " + pts[0].y;
        for (let j = 1; j < pts.length; j++) d += " L " + pts[j].x + " " + pts[j].y;
        const path = document.createElementNS(NS, "path");
        const group = String(r.group || "roads").toLowerCase();
        path.setAttribute("class", "route " + group);
        path.setAttribute("d", d);
        routesLayer.appendChild(path);
      }
    }

    function applyFrontier() {
      ensureOverlay();
      if (!frontierLayer) return;
      frontierLayer.innerHTML = "";
      frontierLayer.style.display = frontierVisible ? "" : "none";
      if (!frontierVisible) return;
      const r = Math.max(4, cellRadiusCache * 0.85);
      const list = frontierDots || [];
      for (let i = 0; i < list.length; i++) {
        const f = list[i];
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("class", "frontier");
        c.setAttribute("cx", String(f.x));
        c.setAttribute("cy", String(f.y));
        c.setAttribute("r", String(r));
        frontierLayer.appendChild(c);
      }
    }

    function applyCohort() {
      ensureOverlay();
      if (!cohortLayer) return;
      cohortLayer.innerHTML = "";
      const list = cohortPins || [];
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        const g = document.createElementNS(NS, "g");
        const followed = !!p.followed;
        const c = document.createElementNS(NS, "circle");
        c.setAttribute("class", "cohort-pin" + (followed ? " followed" : ""));
        c.setAttribute("cx", String(p.x));
        c.setAttribute("cy", String(p.y));
        c.setAttribute("r", followed ? "7" : "5.5");
        g.appendChild(c);
        if (p.count > 0) {
          const t = document.createElementNS(NS, "text");
          t.setAttribute("class", "cohort-count" + (followed ? " followed" : ""));
          t.setAttribute("x", String(p.x));
          t.setAttribute("y", String(p.y));
          t.textContent = p.count > 9 ? "9+" : String(p.count);
          g.appendChild(t);
        }
        cohortLayer.appendChild(g);
      }
    }

    function applyBadges() {
      ensureOverlay();
      if (!badgesLayer) return;
      badgesLayer.innerHTML = "";
      badgesLayer.style.display = zoom >= BADGE_MIN_ZOOM ? "" : "none";
      const list = burgBadges || [];
      for (let i = 0; i < list.length; i++) {
        const b = list[i];
        let ox = 0;
        if (b.port) {
          const c = document.createElementNS(NS, "circle");
          c.setAttribute("class", "badge-port");
          c.setAttribute("cx", String(b.x + 7 + ox));
          c.setAttribute("cy", String(b.y - 7));
          c.setAttribute("r", "3.2");
          badgesLayer.appendChild(c);
          ox += 7;
        }
        if (b.fort) {
          const r = document.createElementNS(NS, "rect");
          r.setAttribute("class", "badge-fort");
          r.setAttribute("x", String(b.x + 4.5 + ox));
          r.setAttribute("y", String(b.y - 10));
          r.setAttribute("width", "5.5");
          r.setAttribute("height", "5.5");
          r.setAttribute("rx", "0.8");
          badgesLayer.appendChild(r);
        }
      }
      lodKey = -1;
      syncLod();
    }

    function applyDelta(data) {
      if (Number.isFinite(data.cellRadius)) cellRadiusCache = Number(data.cellRadius);
      applyHeat(data.heat, data.cellRadius);
      applyOwnership(data);
      if (data.burgVisuals && data.burgVisuals.length) {
        applyBurgVisuals(data.burgVisuals);
      } else {
        hasGlyphs = false;
        setFmgIconsHidden(false);
        applyBurgs(data.burgs);
      }
      if (data.frontier) {
        frontierDots = data.frontier;
        applyFrontier();
      }
      if (data.cohort) {
        cohortPins = data.cohort;
        applyCohort();
      }
      if (data.badges) {
        burgBadges = data.badges;
        applyBadges();
      }
      if (data.routes) {
        routePolylines = data.routes;
        applyRoutes();
      }
      const flashes = data.flashes || [];
      for (let i = 0; i < flashes.length; i++) {
        const f = flashes[i];
        flashAt(Number(f.x), Number(f.y), f.kind, f.eventId);
      }
    }

    vp.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = vp.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const before = screenToMap(mx, my);
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom * factor));
      const after = screenToMap(mx, my);
      cx += before.x - after.x;
      cy += before.y - after.y;
      apply();
    }, { passive: false });

    vp.addEventListener("pointerdown", (e) => {
      dragging = true;
      pointerMoved = false;
      pointerStartX = e.clientX;
      pointerStartY = e.clientY;
      lastX = e.clientX;
      lastY = e.clientY;
      vp.classList.add("drag");
      vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      const movedX = e.clientX - pointerStartX;
      const movedY = e.clientY - pointerStartY;
      if (!pointerMoved && (movedX * movedX + movedY * movedY) > CLICK_PX * CLICK_PX) {
        pointerMoved = true;
      }
      const { w: vw, h: vh } = viewSize();
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      cx -= (dx / Math.max(1, vp.clientWidth)) * vw;
      cy -= (dy / Math.max(1, vp.clientHeight)) * vh;
      lastX = e.clientX;
      lastY = e.clientY;
      apply();
    });
    function endDrag(e) {
      const wasClick = dragging && !pointerMoved;
      dragging = false;
      vp.classList.remove("drag");
      try { vp.releasePointerCapture(e.pointerId); } catch (_) {}
      if (wasClick) emitBurgClick(e.clientX, e.clientY);
    }
    vp.addEventListener("pointerup", endDrag);
    vp.addEventListener("pointercancel", endDrag);
    resetBtn.addEventListener("click", fit);
    window.addEventListener("resize", fit);

    window.addEventListener("message", (e) => {
      const data = e.data;
      if (!data || typeof data.type !== "string") return;
      if (data.type === "back-life-focus") {
        focusOn(Number(data.x), Number(data.y));
        return;
      }
      if (data.type === "back-life-focus-clear") {
        clearFocus();
        return;
      }
      if (data.type === "back-life-heat-toggle") {
        setHeatVisible(!!data.on);
        return;
      }
      if (data.type === "back-life-routes-toggle") {
        routesVisible = !!data.on;
        applyRoutes();
        return;
      }
      if (data.type === "back-life-frontier-toggle") {
        frontierVisible = !!data.on;
        applyFrontier();
        return;
      }
      if (data.type === "back-life-burg-labels") {
        setBurgLabels(data.labels, data.populationRate);
        return;
      }
      if (data.type === "back-life-world-delta") {
        applyDelta(data);
        return;
      }
      if (data.type === "back-life-overlays") {
        if (Number.isFinite(data.cellRadius)) cellRadiusCache = Number(data.cellRadius);
        if (data.frontier) frontierDots = data.frontier;
        if (data.cohort) cohortPins = data.cohort;
        if (data.badges) burgBadges = data.badges;
        if (data.routes) routePolylines = data.routes;
        applyFrontier();
        applyCohort();
        applyBadges();
        applyRoutes();
        return;
      }
      if (data.type === "back-life-itinerary") {
        applyItinerary(data);
        return;
      }
      if (data.type === "back-life-itinerary-clear") {
        applyItinerary({ points: [], stops: [] });
      }
    });

    requestAnimationFrame(function () {
      fit();
      parent.postMessage({ type: "back-life-map-ready" }, "*");
    });
  </script>
</body>
</html>`;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
