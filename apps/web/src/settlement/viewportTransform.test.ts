import { describe, expect, it } from "vitest";
import {
  IDENTITY_VIEWPORT,
  clampScale,
  panBy,
  viewportCss,
  zoomAt,
} from "./viewportTransform";

describe("viewportTransform", () => {
  it("clamps scale", () => {
    expect(clampScale(0.1)).toBe(0.5);
    expect(clampScale(99)).toBe(8);
    expect(clampScale(2)).toBe(2);
  });

  it("zooms toward the cursor", () => {
    const next = zoomAt({ x: 0, y: 0, scale: 1 }, 100, 50, 2);
    expect(next.scale).toBe(2);
    // Point (100,50) in content stays under cursor:
    // contentX = (mx - x) / scale → (100 - x) / 2 = 100 → x = -100
    expect(next.x).toBe(-100);
    expect(next.y).toBe(-50);
  });

  it("pans by delta", () => {
    expect(panBy(IDENTITY_VIEWPORT, 10, -4)).toEqual({ x: 10, y: -4, scale: 1 });
  });

  it("formats css transform", () => {
    expect(viewportCss({ x: 1.5, y: -2, scale: 1.25 })).toBe(
      "translate(1.5px, -2px) scale(1.25)",
    );
  });
});
