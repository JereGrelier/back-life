import { describe, expect, it } from "vitest";
import { formatBurgDeepLink, parseBurgDeepLink } from "./burgDeepLink";

describe("parseBurgDeepLink", () => {
  it("reads #burg=id", () => {
    expect(parseBurgDeepLink("#burg=42")).toBe(42);
    expect(parseBurgDeepLink("burg=7")).toBe(7);
  });

  it("rejects junk", () => {
    expect(parseBurgDeepLink("")).toBeNull();
    expect(parseBurgDeepLink("#burg=0")).toBeNull();
    expect(parseBurgDeepLink("#burg=-1")).toBeNull();
    expect(parseBurgDeepLink("#person=1")).toBeNull();
    expect(parseBurgDeepLink("#burg=1.5")).toBeNull();
  });
});

describe("formatBurgDeepLink", () => {
  it("formats fragment", () => {
    expect(formatBurgDeepLink(12)).toBe("#burg=12");
  });
});
