import type { Burg } from "@back-life/shared";
import type { AzgaarBurgInput } from "settlemaker";

/** People count above which a non-capital burg requests a shanty if FMG omitted the flag. */
export const SHANTY_POPULATION_THRESHOLD = 8_000;

/** High-contrast map on a paper plate inside the dark inspect panel. */
export const SETTLEMENT_THEME = "parchment" as const;

export interface SettlementMapArgs {
  readonly burg: Burg;
  readonly mapSeed: string;
  readonly populationRate: number;
}

export interface MappedSettlement {
  readonly input: AzgaarBurgInput;
  /** Positive SettleMaker seed derived from mapSeed + burg id. */
  readonly seed: number;
  /** Stable IndexedDB / memory cache key. */
  readonly cacheKey: string;
}

/**
 * Deterministic positive 32-bit seed from FMG map seed + burg id
 * (same burg always regenerates the same plan).
 */
export function settlementSeed(mapSeed: string, burgId: number): number {
  const raw = `${mapSeed}|burg:${burgId}`;
  let h = 2166136261;
  for (let i = 0; i < raw.length; i += 1) {
    h ^= raw.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // SettleMaker / Watabou expect seed > 0
  return (h >>> 0) % 2_147_483_647 || 1;
}

/** FMG population points → integer inhabitants for SettleMaker. */
export function settlementPopulation(units: number, populationRate: number): number {
  return Math.max(1, Math.round(Math.max(0, units) * Math.max(0, populationRate)));
}

/**
 * Map a Back Life burg to SettleMaker input.
 * Missing FMG plaza/temple/shanty are derived: capital → plaza+temple; large pop → shanty.
 */
export function mapBurgToSettlement(args: SettlementMapArgs): MappedSettlement {
  const { burg, mapSeed, populationRate } = args;
  const population = settlementPopulation(burg.population, populationRate);
  const plaza = burg.plaza || burg.capital;
  const temple = burg.temple || burg.capital;
  const shanty =
    burg.shanty || (!burg.capital && population >= SHANTY_POPULATION_THRESHOLD);

  const input: AzgaarBurgInput = {
    name: burg.name,
    population,
    port: burg.port,
    citadel: burg.citadel || burg.capital,
    walls: burg.walls,
    plaza,
    temple,
    shanty,
    capital: burg.capital,
  };

  const seed = settlementSeed(mapSeed, burg.id);
  // Omit exact population: yearly growth must not bust the cache / re-spin the worker
  // while a burg fiche stays open during Play. Theme is part of the key (v2 = parchment).
  const cacheKey = [
    "settlement.v2",
    SETTLEMENT_THEME,
    seed,
    burg.id,
    Number(input.port),
    Number(input.walls),
    Number(input.citadel),
    Number(input.plaza),
    Number(input.temple),
    Number(input.shanty),
    Number(input.capital),
  ].join(":");

  return { input, seed, cacheKey };
}
