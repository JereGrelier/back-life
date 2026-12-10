export interface VirtualWindowInput {
  readonly count: number;
  readonly rowHeight: number;
  readonly scrollTop: number;
  readonly viewportHeight: number;
  readonly overscan?: number;
}

export interface VirtualWindow {
  readonly start: number;
  readonly end: number;
  readonly offsetY: number;
  readonly totalHeight: number;
}

/** Compute the visible slice for a fixed-row virtual list. */
export function virtualWindow(input: VirtualWindowInput): VirtualWindow {
  const count = Math.max(0, Math.floor(input.count));
  const rowHeight = Math.max(1, input.rowHeight);
  const overscan = Math.max(0, Math.floor(input.overscan ?? 6));
  const scrollTop = Math.max(0, input.scrollTop);
  const viewportHeight = Math.max(0, input.viewportHeight);

  if (count === 0) {
    return { start: 0, end: 0, offsetY: 0, totalHeight: 0 };
  }

  const rawStart = Math.floor(scrollTop / rowHeight);
  const visible = Math.ceil(viewportHeight / rowHeight) + 1;
  const start = Math.max(0, rawStart - overscan);
  const end = Math.min(count, rawStart + visible + overscan);

  return {
    start,
    end,
    offsetY: start * rowHeight,
    totalHeight: count * rowHeight,
  };
}
