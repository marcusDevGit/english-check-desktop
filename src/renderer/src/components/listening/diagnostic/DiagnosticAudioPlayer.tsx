import { Loader2, Square, Volume2 } from 'lucide-react'
import type { AppLanguage } from '../../../../../shared/ipc-contracts'

export function deterministicShuffle<T>(items: readonly T[], seedKey: string): T[] {
  const result = [...items]
  let hash = 2166136261
  for (let i = 0; i < seedKey.length; i += 1) {
    hash ^= seedKey.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }

  for (let i = result.length - 1; i > 0; i -= 1) {
    hash ^= hash << 13
    hash ^= hash >>> 17
    hash ^= hash << 5
    const j = Math.abs(hash) % (i + 1)
    const tmp = result[i]!
    result[i] = result[j]!
    result[j] = tmp
  }

  return result
}

export function formatShortDate(iso: string, language: AppLanguage): string {
  try {
    return new Date(iso).toLocaleDateString(
      language === 'pt-BR' ? 'pt-BR' : 'en-US',
      {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit'
      }
    )
  } catch {
    return iso.slice(0, 10)
  }
}

export function scoreBarColor(score: number): string {
  if (score >= 80) return 'bg-secondary'
  if (score >= 55) return 'bg-primary'
  return 'bg-error'
}

interface DiagnosticAudioPlayerProps {
  isLoadingAudio: boolean
  isSpeaking: boolean
  replaysCount: number
  idleLabel: string
  loadingLabel: string
  stopLabel: string
  replaysLabel: string
  variant?: 'primary' | 'secondary'
  onTogglePlay: () => void
}

export function DiagnosticAudioPlayer({
  isLoadingAudio,
  isSpeaking,
  replaysCount,
  idleLabel,
  loadingLabel,
  stopLabel,
  replaysLabel,
  variant = 'primary',
  onTogglePlay
}: DiagnosticAudioPlayerProps) {
  const toneClass =
    variant === 'secondary'
      ? 'bg-secondary text-on-secondary'
      : 'bg-primary text-on-primary'

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        onClick={onTogglePlay}
        className={`flex items-center gap-2 rounded-full px-6 py-3 text-xs font-semibold shadow-md transition-all hover:brightness-110 ${toneClass}`}
      >
        {isLoadingAudio ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : isSpeaking ? (
          <Square className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Volume2 className="h-4 w-4" />
        )}
        <span>
          {isLoadingAudio ? loadingLabel : isSpeaking ? stopLabel : idleLabel}
        </span>
      </button>
      <span className="font-mono text-[10px] text-outline">
        {replaysCount} {replaysLabel}
      </span>
    </div>
  )
}
