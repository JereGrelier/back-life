interface ReplayBarProps {
  minYear: number | null;
  maxYear: number | null;
  currentYear: number;
  disabled?: boolean;
  onSeek: (year: number) => void;
}

export function ReplayBar({
  minYear,
  maxYear,
  currentYear,
  disabled = false,
  onSeek,
}: ReplayBarProps) {
  if (minYear == null || maxYear == null || maxYear <= minYear) {
    return null;
  }

  return (
    <div className="replay-bar" role="group" aria-label="Replay année">
      <span className="meta">Replay</span>
      <input
        type="range"
        min={minYear}
        max={maxYear}
        value={Math.min(maxYear, Math.max(minYear, currentYear))}
        disabled={disabled}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-valuemin={minYear}
        aria-valuemax={maxYear}
        aria-valuenow={currentYear}
        aria-label="Année"
      />
      <span className="meta">
        {minYear} → {currentYear} / {maxYear}
      </span>
    </div>
  );
}
