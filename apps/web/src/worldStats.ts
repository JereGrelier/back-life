import type { World } from "@back-life/shared";
import { formatPopulation } from "./inspect";

export interface WorldStats {
  readonly urbanPopulationDisplay: string;
  readonly totalStateWealth: number;
  readonly yearEventCount: number;
  readonly warCount: number;
}

export function buildWorldStats(world: World): WorldStats {
  const urbanUnits = world.burgs.reduce((sum, b) => sum + b.population, 0);
  const totalStateWealth = world.states.reduce((sum, s) => sum + s.wealth, 0);
  const year = world.meta.year;
  let yearEventCount = 0;
  let warCount = 0;
  for (const event of world.events) {
    if (event.year === year) yearEventCount += 1;
    if (event.kind === "war") warCount += 1;
  }
  return {
    urbanPopulationDisplay: formatPopulation(urbanUnits, world.meta.populationRate),
    totalStateWealth: Math.round(totalStateWealth),
    yearEventCount,
    warCount,
  };
}
