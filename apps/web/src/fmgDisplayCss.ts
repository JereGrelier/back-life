/**
 * Essential FMG display rules from Azgaar's `src/index.css`.
 * The .map SVG stores layers + masks in defs, but FMG applies masks via CSS
 * (e.g. landmass/statesBody → url(#land)). Without this, landmass is a full
 * unmasked rect and hides oceanLayers coastal shelves.
 */
export const FMG_DISPLAY_CSS = `
#map {
  mask-mode: alpha;
  mask-clip: no-clip;
  fill-rule: evenodd;
}

[data-layer="landmass"] {
  mask: url(#land);
  -webkit-mask: url(#land);
  fill-rule: evenodd;
}

[data-layer="lakes"] {
  mask: url(#water);
  -webkit-mask: url(#water);
}

[data-layer="ocean"] > [data-group="oceanLayers"],
[data-layer="heightmap"] {
  fill-rule: evenodd;
}

[data-layer="coastline"] {
  fill: none;
  stroke-linejoin: round;
}

[data-layer="states"] > [data-group="statesBody"],
#provincesBody,
[data-layer="religions"],
[data-layer="biomes"],
[data-layer="cultures"] {
  stroke-linejoin: round;
  fill-rule: evenodd;
  mask: url(#land);
  -webkit-mask: url(#land);
}

[data-layer="population"] > [data-group="populationCells"] {
  stroke-dasharray: none;
  stroke-linejoin: round;
  fill-rule: evenodd;
  mask: url(#land);
  -webkit-mask: url(#land);
}

[data-layer="borders"] {
  stroke-linejoin: round;
  fill: none;
}

[data-layer="rivers"] {
  stroke: none;
  mask: url(#land);
  -webkit-mask: url(#land);
  fill-rule: nonzero;
}

[data-layer="routes"] {
  fill: none;
}

/* Emphasize FMG roads when the Routes calque is on. */
svg.backlife-routes-on [data-layer="routes"] {
  stroke-opacity: 0.95;
  stroke-width: 1.65;
  filter: drop-shadow(0 0 1.2px rgba(232, 238, 244, 0.55));
}

[data-layer="states"] > [data-group="statesHalo"] {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

[data-layer="relief"] {
  fill-rule: nonzero;
}
`.trim();
