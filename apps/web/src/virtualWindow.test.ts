import { describe, expect, it } from "vitest";
import { virtualWindow } from "./virtualWindow";

describe("virtualWindow", () => {
  it("returns empty window for zero count", () => {
    expect(
      virtualWindow({ count: 0, rowHeight: 56, scrollTop: 0, viewportHeight: 400 }),
    ).toEqual({ start: 0, end: 0, offsetY: 0, totalHeight: 0 });
  });

  it("windows the middle of a long list with overscan", () => {
    const win = virtualWindow({
      count: 2000,
      rowHeight: 56,
      scrollTop: 5600,
      viewportHeight: 400,
      overscan: 4,
    });
    // scrollTop 5600 → index 100; overscan 4 → start 96
    expect(win.start).toBe(96);
    expect(win.offsetY).toBe(96 * 56);
    expect(win.totalHeight).toBe(2000 * 56);
    expect(win.end).toBeGreaterThan(win.start);
    expect(win.end).toBeLessThanOrEqual(2000);
  });

  it("clamps to list bounds at the end", () => {
    const win = virtualWindow({
      count: 10,
      rowHeight: 50,
      scrollTop: 400,
      viewportHeight: 200,
      overscan: 8,
    });
    expect(win.start).toBe(0);
    expect(win.end).toBe(10);
  });
});
