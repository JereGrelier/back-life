import { describe, expect, it } from "vitest";
import { pathBetweenCells, polylineBetweenBurgs } from "./routePath.js";
import type { Burg, Cell, Route } from "./world.js";

const cells: Cell[] = [
  {
    id: 1,
    biome: 4,
    biomeColor: "#ccc",
    stateId: 1,
    burgId: 1,
    cultureId: 0,
    pop: 1,
    habitability: 50,
    x: 10,
    y: 10,
  },
  {
    id: 2,
    biome: 4,
    biomeColor: "#ccc",
    stateId: 1,
    burgId: 0,
    cultureId: 0,
    pop: 1,
    habitability: 50,
    x: 50,
    y: 10,
  },
  {
    id: 3,
    biome: 4,
    biomeColor: "#ccc",
    stateId: 1,
    burgId: 2,
    cultureId: 0,
    pop: 1,
    habitability: 50,
    x: 90,
    y: 10,
  },
];

const routes: Route[] = [
  {
    id: 7,
    group: "roads",
    name: "Eastway",
    points: [
      { x: 10, y: 10, cellId: 1 },
      { x: 50, y: 12, cellId: 2 },
      { x: 90, y: 10, cellId: 3 },
    ],
  },
];

const cellRoutes = {
  "1": { "2": 7 },
  "2": { "1": 7, "3": 7 },
  "3": { "2": 7 },
};

const burgA: Burg = {
  id: 1,
  name: "A",
  cellId: 1,
  stateId: 1,
  x: 10,
  y: 10,
  population: 1,
  capital: true,
  wealth: 1,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
};

const burgB: Burg = {
  id: 2,
  name: "B",
  cellId: 3,
  stateId: 1,
  x: 90,
  y: 10,
  population: 1,
  capital: false,
  wealth: 1,
        port: false,
        walls: false,
        citadel: false,
        plaza: false,
        temple: false,
        shanty: false,
};

describe("routePath", () => {
  it("finds a cell path along routes", () => {
    expect(pathBetweenCells(1, 3, cellRoutes, routes)).toEqual([1, 2, 3]);
  });

  it("builds a polyline that follows route control points", () => {
    const poly = polylineBetweenBurgs(burgA, burgB, cellRoutes, routes, cells);
    expect(poly[0]).toMatchObject({ x: 10, y: 10 });
    expect(poly[poly.length - 1]).toMatchObject({ x: 90, y: 10 });
    expect(poly.some((p) => p.x === 50 && p.y === 12)).toBe(true);
  });

  it("falls back to a straight segment without routes", () => {
    const poly = polylineBetweenBurgs(burgA, burgB, {}, [], cells);
    expect(poly).toEqual([
      { x: 10, y: 10, cellId: 1 },
      { x: 90, y: 10, cellId: 3 },
    ]);
  });
});
