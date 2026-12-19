import { PLAYBACK_RATES, type SupportedPlaybackRate } from '../../utils/audio-playback-sequence'

interface PlaybackRateSwitchProps {
  rate: SupportedPlaybackRate
  onChange: (rate: SupportedPlaybackRate) => void
  className?: string
}

export function PlaybackRateSwitch({
  rate,
  onChange,
  className = ''
}: PlaybackRateSwitchProps) {
  return (
    <div
      className={`flex rounded bg-surface-container-high p-0.5 font-mono text-[10px] ${className}`.trim()}
    >
      {PLAYBACK_RATES.map((option) => (
        <button
          key={option}
          type="button"
          onClick={() => onChange(option)}
          className={
            rate === option
              ? 'rounded bg-surface-container px-1.5 py-0.5 font-bold text-primary'
              : 'rounded px-1.5 py-0.5 text-outline hover:text-on-surface'
          }
        >
          {option === 1 ? '1.0x' : `${option.toFixed(2)}x`}
        </button>
      ))}
    </div>
  )
}
