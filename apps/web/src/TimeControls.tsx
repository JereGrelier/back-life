export type Speed = 1 | 5 | 20;

interface TimeControlsProps {
  playing: boolean;
  speed: Speed;
  disabled: boolean;
  onPlayPause: () => void;
  onStep: () => void;
  onReset: () => void;
  onSpeed: (speed: Speed) => void;
}

export function TimeControls({
  playing,
  speed,
  disabled,
  onPlayPause,
  onStep,
  onReset,
  onSpeed,
}: TimeControlsProps) {
  return (
    <div className="controls">
      <button type="button" className="primary" disabled={disabled} onClick={onPlayPause}>
        {playing ? "Pause" : "Play"}
      </button>
      <button type="button" disabled={disabled || playing} onClick={onStep}>
        Step
      </button>
      <button type="button" disabled={disabled} onClick={onReset}>
        Reset
      </button>
      {([1, 5, 20] as const).map((value) => (
        <button
          key={value}
          type="button"
          disabled={disabled}
          aria-pressed={speed === value}
          onClick={() => onSpeed(value)}
          style={speed === value ? { outline: "2px solid #8b4518" } : undefined}
        >
          {value}×
        </button>
      ))}
    </div>
  );
}
