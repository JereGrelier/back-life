import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { MapParseError, parseMap } from "./parseMap.js";

const fixturePath = join(
  dirname(fileURLToPath(import.meta.url)),
  "../../../fixtures/maps/sample-small.map",
);

describe("parseMap", () => {
  it("parses the sample fixture", () => {
    const raw = readFileSync(fixturePath, "utf8");
    const world = parseMap(raw, { seed: "test" });

    expect(world.meta.fmgVersion).toBe("1.112.1");
    expect(world.meta.mapName).toBe("Sampleland");
    expect(world.meta.populationRate).toBe(1000);
    expect(world.meta.graphWidth).toBe(400);
    expect(world.meta.graphHeight).toBe(300);
    expect(world.meta.year).toBe(0);
    expect(world.meta.seed).toBe("test");

    expect(world.cells).toHaveLength(12);
    expect(world.states.map((s) => s.name)).toEqual(["Aldoria", "Boreal"]);
    expect(world.burgs.map((b) => b.name)).toEqual([
      "Northport",
      "Frosthaven",
      "Millford",
    ]);
    expect(world.burgs[0]?.capital).toBe(true);
    expect(world.cells.some((c) => c.pop > 0)).toBe(true);
    expect(world.states.every((s) => s.wealth >= 0)).toBe(true);
    expect(world.cells.every((c) => Number.isFinite(c.x) && Number.isFinite(c.y))).toBe(
      true,
    );
    expect(world.cells.every((c) => c.biomeColor.startsWith("#"))).toBe(true);
    const northportCell = world.cells.find((c) => c.id === 2);
    expect(northportCell?.x).toBe(120);
    expect(northportCell?.y).toBe(80);
    expect(world.mapSvg).toBeNull(); // fixture SVG is an empty placeholder
  });

  it("rejects truncated files", () => {
    expect(() => parseMap("1.0|x|y|seed|1|1")).toThrow(MapParseError);
  });

  it("parses JSON settings when present", () => {
    const raw = readFileSync(fixturePath, "utf8");
    const lines = raw.split("\r\n");
    lines[1] = JSON.stringify({
      lore: { name: "JsonLand" },
      units: { population: { scale: 500 } },
    });
    const world = parseMap(lines.join("\r\n"));
    expect(world.meta.mapName).toBe("JsonLand");
    expect(world.meta.populationRate).toBe(500);
  });
});
