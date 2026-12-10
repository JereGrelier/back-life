import { describe, expect, it } from "vitest";
import type { Burg } from "@back-life/shared";
import {
  SHANTY_POPULATION_THRESHOLD,
  mapBurgToSettlement,
  settlementPopulation,
  settlementSeed,
} from "./mapInput";

function burg(partial: Partial<Burg> & Pick<Burg, "id" | "name">): Burg {
  return {
    cellId: 1,
    stateId: 1,
    x: 0,
    y: 0,
    population: 1,
    capital: false,
    wealth: 1,
    port: false,
    walls: false,
    citadel: false,
    plaza: false,
    temple: false,
    shanty: false,
    ...partial,
  };
}

describe("settlementSeed", () => {
  it("is stable for the same mapSeed + burgId", () => {
    expect(settlementSeed("abc", 7)).toBe(settlementSeed("abc", 7));
  });

  it("changes when mapSeed or burgId changes", () => {
    expect(settlementSeed("abc", 7)).not.toBe(settlementSeed("abc", 8));
    expect(settlementSeed("abc", 7)).not.toBe(settlementSeed("xyz", 7));
  });

  it("is always a positive int", () => {
    for (const id of [1, 99, 1_000_007]) {
      const s = settlementSeed("poc-seed", id);
      expect(s).toBeGreaterThan(0);
      expect(Number.isInteger(s)).toBe(true);
    }
  });
});

describe("settlementPopulation", () => {
  it("multiplies FMG units by populationRate", () => {
    expect(settlementPopulation(8.5, 1000)).toBe(8500);
  });

  it("floors at 1 for SettleMaker", () => {
    expect(settlementPopulation(0, 1000)).toBe(1);
  });
});

describe("mapBurgToSettlement", () => {
  it("maps flags and multiplies population", () => {
    const mapped = mapBurgToSettlement({
      burg: burg({
        id: 3,
        name: "Millford",
        population: 2.1,
        port: true,
        walls: true,
        citadel: false,
      }),
      mapSeed: "poc-seed",
      populationRate: 1000,
    });
    expect(mapped.input).toMatchObject({
      name: "Millford",
      population: 2100,
      port: true,
      walls: true,
      citadel: false,
      capital: false,
      plaza: false,
      temple: false,
      shanty: false,
    });
    expect(mapped.seed).toBe(settlementSeed("poc-seed", 3));
    expect(mapped.cacheKey).toContain(String(mapped.seed));
    expect(mapped.cacheKey).not.toContain("2100");
  });

  it("derives plaza/temple/citadel for capitals when FMG flags are off", () => {
    const mapped = mapBurgToSettlement({
      burg: burg({ id: 1, name: "Cap", capital: true, population: 5 }),
      mapSeed: "s",
      populationRate: 1000,
    });
    expect(mapped.input.plaza).toBe(true);
    expect(mapped.input.temple).toBe(true);
    expect(mapped.input.citadel).toBe(true);
    expect(mapped.input.capital).toBe(true);
  });

  it("derives shanty for large non-capitals", () => {
    const units = SHANTY_POPULATION_THRESHOLD / 1000;
    const mapped = mapBurgToSettlement({
      burg: burg({ id: 9, name: "Big", population: units, capital: false }),
      mapSeed: "s",
      populationRate: 1000,
    });
    expect(mapped.input.population).toBe(SHANTY_POPULATION_THRESHOLD);
    expect(mapped.input.shanty).toBe(true);
  });

  it("keeps explicit FMG plaza/temple/shanty", () => {
    const mapped = mapBurgToSettlement({
      burg: burg({
        id: 2,
        name: "Town",
        capital: false,
        population: 1,
        plaza: true,
        temple: true,
        shanty: true,
      }),
      mapSeed: "s",
      populationRate: 1000,
    });
    expect(mapped.input.plaza).toBe(true);
    expect(mapped.input.temple).toBe(true);
    expect(mapped.input.shanty).toBe(true);
  });
});
