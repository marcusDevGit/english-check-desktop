import { Play, Square } from 'lucide-react'
import type { AppLanguage } from '../../../../shared/ipc-contracts'

interface PlaybackRecordingButtonProps {
  language: AppLanguage
  isPlaying: boolean
  onToggle: () => void
}

export function PlaybackRecordingButton({
  language,
  isPlaying,
  onToggle
}: PlaybackRecordingButtonProps) {
  const isPt = language === 'pt-BR'

  return (
    <button
      type="button"
      onClick={onToggle}
      className="flex items-center gap-1.5 rounded-xl bg-surface-container px-3 py-2 text-xs text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
    >
      {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
      <span>
        {isPlaying
          ? isPt
            ? 'Parar'
            : 'Stop'
          : isPt
            ? 'Ouvir Minha Voz'
            : 'Play Voice'}
      </span>
    </button>
  )
}
