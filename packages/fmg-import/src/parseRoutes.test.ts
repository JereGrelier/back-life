import { describe, expect, it } from "vitest";
import { parseRoutesFromLines } from "./parseRoutes.js";

describe("parseRoutesFromLines", () => {
  it("extracts routes and cellRoutes from scattered JSON lines", () => {
    const lines = [
      "noise",
      JSON.stringify({
        "1": { "2": 9 },
        "2": { "1": 9, "3": 9 },
      }),
      "more noise",
      JSON.stringify([
        {
          i: 9,
          group: "roads",
          name: "King's Road",
          points: [
            [10, 10, 1],
            [50, 10, 2],
            [90, 10, 3],
          ],
        },
      ]),
    ];
    const parsed = parseRoutesFromLines(lines);
    expect(parsed.routes).toHaveLength(1);
    expect(parsed.routes[0]?.name).toBe("King's Road");
    expect(parsed.routes[0]?.points).toHaveLength(3);
    expect(parsed.cellRoutes["1"]?.["2"]).toBe(9);
  });

  it("returns empty when absent", () => {
    expect(parseRoutesFromLines(["{}", "[]", "hello"])).toEqual({
      routes: [],
      cellRoutes: {},
    });
  });
});
