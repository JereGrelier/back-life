export interface ViewportTransform {
  readonly x: number;
  readonly y: number;
  readonly scale: number;
}

export const VIEWPORT_MIN_SCALE = 0.5;
export const VIEWPORT_MAX_SCALE = 8;
export const VIEWPORT_ZOOM_FACTOR = 1.12;

export const IDENTITY_VIEWPORT: ViewportTransform = { x: 0, y: 0, scale: 1 };

export function clampScale(scale: number): number {
  return Math.min(VIEWPORT_MAX_SCALE, Math.max(VIEWPORT_MIN_SCALE, scale));
}

/** Zoom keeping the content point under (mx, my) fixed in the viewport. */
export function zoomAt(
  current: ViewportTransform,
  mx: number,
  my: number,
  factor: number,
): ViewportTransform {
  const nextScale = clampScale(current.scale * factor);
  if (nextScale === current.scale) return current;
  const ratio = nextScale / current.scale;
  return {
    scale: nextScale,
    x: mx - (mx - current.x) * ratio,
    y: my - (my - current.y) * ratio,
  };
}

export function panBy(current: ViewportTransform, dx: number, dy: number): ViewportTransform {
  if (dx === 0 && dy === 0) return current;
  return { ...current, x: current.x + dx, y: current.y + dy };
}

export function viewportCss(t: ViewportTransform): string {
  return `translate(${t.x}px, ${t.y}px) scale(${t.scale})`;
}
