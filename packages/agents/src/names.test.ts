import { createRng } from "@back-life/shared";
import { describe, expect, it } from "vitest";
import { pickPersonName } from "./names.js";

describe("pickPersonName", () => {
  it("yields unique names across a cohort-sized draw", () => {
    const rng = createRng("names-variety");
    const used = new Set<string>();
    for (let i = 0; i < 24; i += 1) {
      const name = pickPersonName(rng, undefined, used, i % 2 === 0 ? "Fokakhal" : "Terra Veni");
      expect(used.has(name)).toBe(false);
      used.add(name);
    }
    expect(used.size).toBe(24);
  });

  it("is deterministic for the same seed", () => {
    const a = pickPersonName(createRng("n1"), undefined, new Set(), "Alpha");
    const b = pickPersonName(createRng("n1"), undefined, new Set(), "Alpha");
    expect(a).toBe(b);
  });

  it("varies when the seed changes", () => {
    const used = new Set<string>();
    const a = pickPersonName(createRng("seed-a"), undefined, used);
    const b = pickPersonName(createRng("seed-b"), undefined, used);
    expect(a).not.toBe(b);
  });
});
