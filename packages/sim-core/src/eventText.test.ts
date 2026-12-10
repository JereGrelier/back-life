import { createRng } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import { narrateEvent } from "./eventText.js";

describe("narrateEvent", () => {
  it("is deterministic for the same seed", () => {
    const ctx = {
      stateName: "Aldoria",
      otherStateName: "Boreal",
      capitalName: "Northport",
      cultureName: "Riverfolk",
      burgName: "Millford",
      delta: 42,
    };
    const a = narrateEvent("boom", ctx, createRng("n1"));
    const b = narrateEvent("boom", ctx, createRng("n1"));
    expect(a).toEqual(b);
    expect(a.title.length).toBeGreaterThan(0);
    expect(a.body.split(/[.!?]/).filter((s) => s.trim().length > 0).length).toBeGreaterThanOrEqual(
      2,
    );
  });

  it("diverges across seeds", () => {
    const ctx = { stateName: "Aldoria", otherStateName: "Boreal" };
    const a = narrateEvent("war", { ...ctx, flavour: "raid" }, createRng("x"));
    const b = narrateEvent("war", { ...ctx, flavour: "raid" }, createRng("y"));
    expect(a.title !== b.title || a.body !== b.body).toBe(true);
  });

  it("includes seize flavour details", () => {
    const text = narrateEvent(
      "war",
      {
        stateName: "A",
        otherStateName: "B",
        flavour: "seize",
        cellId: 12,
      },
      createRng("seize"),
    );
    expect(text.title).toContain("seizes");
    expect(text.body).toMatch(/12|frontier/i);
  });
});
