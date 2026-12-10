import type { WorldStats } from "./worldStats";

interface StatsStripProps {
  stats: WorldStats;
}

export function StatsStrip({ stats }: StatsStripProps) {
  return (
    <div className="stats-strip" aria-label="Statistiques du monde">
      <span>
        Pop. urbaine <strong>{stats.urbanPopulationDisplay}</strong>
      </span>
      <span>
        Richesse états <strong>¤{stats.totalStateWealth}</strong>
      </span>
      <span>
        Events année <strong>{stats.yearEventCount}</strong>
      </span>
      <span>
        Guerres <strong>{stats.warCount}</strong>
      </span>
    </div>
  );
}
