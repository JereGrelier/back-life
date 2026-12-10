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

  it("does not let style maps wipe real cellRoutes", () => {
    const lines = [
      JSON.stringify({
        "10": { "11": 1, "12": 1 },
        "11": { "10": 1 },
        "12": { "10": 1 },
      }),
      JSON.stringify([
        {
          i: 1,
          group: "roads",
          points: [
            [0, 0, 10],
            [1, 0, 11],
          ],
        },
      ]),
      // FMG-ish false positive later in the file
      JSON.stringify({
        foo: { attrs: { opacity: null, filter: null } },
        bar: { attrs: { opacity: null, filter: null } },
      }),
      // Glacier-like point array must not replace roads
      JSON.stringify([
        { i: 0, type: "glacier", points: [[0, 0], [1, 1]] },
        { i: 1, type: "glacier", points: [[2, 2], [3, 3]] },
        { i: 2, type: "glacier", points: [[4, 4], [5, 5]] },
      ]),
    ];
    const parsed = parseRoutesFromLines(lines);
    expect(Object.keys(parsed.cellRoutes).length).toBe(3);
    expect(parsed.cellRoutes["10"]?.["11"]).toBe(1);
    expect(parsed.routes).toHaveLength(1);
    expect(parsed.routes[0]?.group).toBe("roads");
  });

  it("returns empty when absent", () => {
    expect(parseRoutesFromLines(["{}", "[]", "hello"])).toEqual({
      routes: [],
      cellRoutes: {},
    });
  });
});
