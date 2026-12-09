/** Build a standalone HTML document that pan/zooms an FMG SVG + live overlay. */
export function buildFmgViewerHtml(mapSvg: string, title: string): string {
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
      background: #1b2838;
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
      transform-origin: 0 0;
      will-change: transform;
    }
    #stage svg {
      display: block;
      max-width: none;
      background: transparent;
    }
    #landmass {
      fill: #c5d7e4 !important;
      opacity: 0.92;
    }
    #statesBody {
      opacity: 0.62 !important;
    }
    /* Conquest markers only — not a full cell lattice. */
    #backlife-overlay .own {
      opacity: 0.55;
      stroke: #1c1914;
      stroke-width: 1;
    }
    #labels text,
    #burgLabels text,
    g[data-layer="labels"] text {
      paint-order: stroke fill;
      stroke: #16120e;
      stroke-width: 0.32em;
      stroke-linejoin: round;
      stroke-opacity: 0.9;
    }
    #backlife-overlay,
    #backlife-focus,
    #backlife-flash {
      pointer-events: none;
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
    <span>Molette : zoom · Glisser : pan · Overlay sim live</span>
    <button type="button" id="reset">Reset vue</button>
  </div>
  <div id="vp"><div id="stage">${mapSvg}</div></div>
  <script>
    const vp = document.getElementById("vp");
    const stage = document.getElementById("stage");
    const resetBtn = document.getElementById("reset");
    const svg = stage.querySelector("svg");
    const NS = "http://www.w3.org/2000/svg";

    let scale = 1;
    let tx = 0;
    let ty = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    let focusGroup = null;
    let overlayRoot = null;
    let ownershipLayer = null;
    let burgsLayer = null;
    let flashLayer = null;
    const ownershipNodes = new Map();

    const FLASH_COLORS = {
      war: "#d94a3c",
      border_shift: "#f0c24b",
      boom: "#3cb371",
      decline: "#8b5a2b"
    };

    function mapSize() {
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

    function apply() {
      stage.style.transform = "translate(" + tx + "px," + ty + "px) scale(" + scale + ")";
    }

    function fit() {
      if (!svg) return;
      const { w: sw, h: sh } = mapSize();
      const pad = 24;
      const sx = (vp.clientWidth - pad * 2) / sw;
      const sy = (vp.clientHeight - pad * 2) / sh;
      scale = Math.max(0.05, Math.min(sx, sy));
      tx = (vp.clientWidth - sw * scale) / 2;
      ty = (vp.clientHeight - sh * scale) / 2;
      apply();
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
      ownershipLayer = document.createElementNS(NS, "g");
      ownershipLayer.setAttribute("data-layer", "ownership");
      burgsLayer = document.createElementNS(NS, "g");
      burgsLayer.setAttribute("data-layer", "burgs");
      flashLayer = document.createElementNS(NS, "g");
      flashLayer.setAttribute("id", "backlife-flash");
      overlayRoot.appendChild(ownershipLayer);
      overlayRoot.appendChild(burgsLayer);
      overlayRoot.appendChild(flashLayer);
      svg.appendChild(overlayRoot);
      ownershipNodes.clear();
      return overlayRoot;
    }

    function focusOn(x, y) {
      if (!svg || !Number.isFinite(x) || !Number.isFinite(y)) return;
      const g = ensureFocusGroup();
      if (!g) return;
      g.setAttribute("transform", "translate(" + x + "," + y + ")");
      g.style.display = "block";

      const targetScale = Math.min(4.5, Math.max(scale, 2.2));
      scale = targetScale;
      tx = vp.clientWidth / 2 - x * scale;
      ty = vp.clientHeight / 2 - y * scale;
      apply();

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

    function flashAt(x, y, kind) {
      ensureOverlay();
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      const color = FLASH_COLORS[kind] || "#f0c24b";
      const c = document.createElementNS(NS, "circle");
      c.setAttribute("cx", String(x));
      c.setAttribute("cy", String(y));
      c.setAttribute("r", "12");
      c.setAttribute("fill", "none");
      c.setAttribute("stroke", color);
      c.setAttribute("stroke-width", "3");
      flashLayer.appendChild(c);
      const anim = c.animate(
        [
          { r: 10, opacity: 0.85 },
          { r: 36, opacity: 0 }
        ],
        { duration: 850, easing: "ease-out" }
      );
      anim.onfinish = function () { c.remove(); };
    }

    function applyDelta(data) {
      applyOwnership(data);
      applyBurgs(data.burgs);
      const flashes = data.flashes || [];
      for (let i = 0; i < flashes.length; i++) {
        const f = flashes[i];
        flashAt(Number(f.x), Number(f.y), f.kind);
      }
    }

    vp.addEventListener("wheel", (e) => {
      e.preventDefault();
      const rect = vp.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const factor = e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const next = Math.min(12, Math.max(0.05, scale * factor));
      const wx = (mx - tx) / scale;
      const wy = (my - ty) / scale;
      scale = next;
      tx = mx - wx * scale;
      ty = my - wy * scale;
      apply();
    }, { passive: false });

    vp.addEventListener("pointerdown", (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      vp.classList.add("drag");
      vp.setPointerCapture(e.pointerId);
    });
    vp.addEventListener("pointermove", (e) => {
      if (!dragging) return;
      tx += e.clientX - lastX;
      ty += e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      apply();
    });
    function endDrag(e) {
      dragging = false;
      vp.classList.remove("drag");
      try { vp.releasePointerCapture(e.pointerId); } catch (_) {}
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
      if (data.type === "back-life-world-delta") {
        applyDelta(data);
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
