import { describe, expect, it } from "vitest";
import { FMG_DISPLAY_CSS } from "./fmgDisplayCss";

describe("FMG_DISPLAY_CSS", () => {
  it("masks landmass and statesBody through #land", () => {
    expect(FMG_DISPLAY_CSS).toContain('[data-layer="landmass"]');
    expect(FMG_DISPLAY_CSS).toContain("mask: url(#land)");
    expect(FMG_DISPLAY_CSS).toContain('[data-group="statesBody"]');
  });

  it("masks lakes through #water", () => {
    expect(FMG_DISPLAY_CSS).toContain('[data-layer="lakes"]');
    expect(FMG_DISPLAY_CSS).toContain("mask: url(#water)");
  });

  it("emphasizes FMG routes when calque is on", () => {
    expect(FMG_DISPLAY_CSS).toContain("svg.backlife-routes-on");
    expect(FMG_DISPLAY_CSS).toContain('[data-layer="routes"]');
  });
});
