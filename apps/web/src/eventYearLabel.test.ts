import { describe, expect, it } from "vitest";
import { eventYearLabel } from "./eventYearLabel";

describe("eventYearLabel", () => {
  it("renders year alone without season", () => {
    expect(eventYearLabel({ year: 12 })).toBe("An 12");
  });

  it("appends season label for O3 life events", () => {
    expect(eventYearLabel({ year: 12, season: 0 })).toBe("An 12 · Printemps");
    expect(eventYearLabel({ year: 12, season: 3 })).toBe("An 12 · Hiver");
  });
});
