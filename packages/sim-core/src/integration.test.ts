import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parseMap } from "@back-life/fmg-import";
import { describe, expect, it } from "vitest";
import { runYears } from "./tick.js";

const fixturePath = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../fixtures/maps/sample-small.map",
);

describe("fixture integration", () => {
  it("imports sample-small.map and runs 50 years", () => {
    const world = parseMap(readFileSync(fixturePath, "utf8"), { seed: "integ" });
    const result = runYears(world, 50, "integ");
    expect(result.meta.year).toBe(50);
    expect(result.events.length).toBeGreaterThan(0);
    expect(result.burgs.length).toBe(3);
    expect(result.states.length).toBe(2);
  });
});
