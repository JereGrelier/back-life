/**
 * FMG serializes empty groups as XML self-closing tags (`<g …/>`).
 * When that markup is parsed as HTML (iframe document), the trailing slash
 * is ignored and the `<g>` stays open — often swallowing the rest of the map
 * into a `display:none` layer. Expand those tags to explicit pairs.
 */
const NON_VOID =
  "a|clipPath|defs|filter|foreignObject|g|linearGradient|marker|mask|pattern|radialGradient|svg|switch|symbol|text|textPath|tspan";

const SELF_CLOSING_NON_VOID = new RegExp(`<(${NON_VOID})(\\s[^>/]*)?\\s*/>`, "gi");

export function normalizeFmgSvgForHtml(svg: string): string {
  let out = svg.replace(SELF_CLOSING_NON_VOID, "<$1$2></$1>");
  out = ensureViewBox(out);
  return out;
}

function ensureViewBox(svg: string): string {
  if (/\sviewBox\s*=/i.test(svg)) return svg;
  const match = svg.match(/<svg\b([^>]*)>/i);
  if (!match) return svg;
  const attrs = match[1] ?? "";
  const width = attrs.match(/\bwidth\s*=\s*"([0-9.]+)"/i)?.[1];
  const height = attrs.match(/\bheight\s*=\s*"([0-9.]+)"/i)?.[1];
  if (!width || !height) return svg;
  return svg.replace(/<svg\b/i, `<svg viewBox="0 0 ${width} ${height}"`);
}
