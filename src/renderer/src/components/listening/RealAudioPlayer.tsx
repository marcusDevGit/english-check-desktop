import { FileAudio, Pause, Play, RotateCcw, RotateCw } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { AppLanguage } from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'
import type { ListeningPlaybackRate } from './DialogueListenPane'

export interface ImportedRealAudio {
  fileName: string
  mimeType: string
  bytes: Uint8Array
}

interface RealAudioPlayerProps {
  language: AppLanguage
  audio: ImportedRealAudio
  playbackRate: ListeningPlaybackRate
  onBeforePlay?: () => void
}

function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const whole = Math.floor(seconds)
  const mins = Math.floor(whole / 60)
  const secs = whole % 60
  return `${mins}:${String(secs).padStart(2, '0')}`
}

export function RealAudioPlayer({
  language,
  audio,
  playbackRate,
  onBeforePlay
}: RealAudioPlayerProps) {
  const t = getTranslations(language).listening.importAudio
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const [objectUrl, setObjectUrl] = useState<string | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)

  useEffect(() => {
    const copy = new Uint8Array(audio.bytes.byteLength)
    copy.set(audio.bytes)
    const blob = new Blob([copy.buffer], { type: audio.mimeType })
    const url = URL.createObjectURL(blob)
    setObjectUrl(url)
    setIsPlaying(false)
    setCurrentTime(0)
    setDuration(0)

    return () => {
      if (audioRef.current) {
        audioRef.current.pause()
      }
      URL.revokeObjectURL(url)
    }
  }, [audio])

  useEffect(() => {
    const el = audioRef.current
    if (!el) return
    el.playbackRate = playbackRate
    el.preservesPitch = true
  }, [playbackRate, objectUrl])

  const handleTogglePlay = (): void => {
    const el = audioRef.current
    if (!el) return
    if (isPlaying) {
      el.pause()
      setIsPlaying(false)
      return
    }
    onBeforePlay?.()
    el.playbackRate = playbackRate
    el.preservesPitch = true
    void el
      .play()
      .then(() => setIsPlaying(true))
      .catch(() => setIsPlaying(false))
  }

  const handleSeekOffset = (deltaSeconds: number): void => {
    const el = audioRef.current
    if (!el) return
    const next = Math.min(
      Math.max(0, el.currentTime + deltaSeconds),
      duration || el.duration || 0
    )
    el.currentTime = next
    setCurrentTime(next)
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-secondary/35 bg-secondary-container/15 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <FileAudio className="h-3.5 w-3.5 shrink-0 text-secondary" />
          <span className="truncate text-[11px] font-semibold text-on-surface">
            {t.playerBadge}: {audio.fileName}
          </span>
        </div>
        <span className="shrink-0 font-mono text-[10px] text-secondary">
          {playbackRate === 1 ? '1.0x' : `${playbackRate.toFixed(2)}x`}
        </span>
      </div>

      <p className="text-[10px] leading-relaxed text-on-surface-variant">
        {t.playerHint}
      </p>

      {objectUrl && (
        <audio
          ref={audioRef}
          src={objectUrl}
          preload="metadata"
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration || 0)}
          onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
          onEnded={() => setIsPlaying(false)}
          onPause={() => setIsPlaying(false)}
          onPlay={() => setIsPlaying(true)}
        />
      )}

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleSeekOffset(-5)}
          title="-5s"
          aria-label="-5s"
          className="rounded-lg bg-surface-container p-1.5 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={handleTogglePlay}
          className="flex items-center gap-1.5 rounded-lg bg-secondary px-3 py-1.5 text-[11px] font-semibold text-on-secondary shadow-sm hover:brightness-110"
        >
          {isPlaying ? (
            <Pause className="h-3.5 w-3.5 fill-current" />
          ) : (
            <Play className="h-3.5 w-3.5 fill-current" />
          )}
          <span>{isPlaying ? t.pauseRealBtn : t.playRealBtn}</span>
        </button>

        <button
          type="button"
          onClick={() => handleSeekOffset(5)}
          title="+5s"
          aria-label="+5s"
          className="rounded-lg bg-surface-container p-1.5 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
        >
          <RotateCw className="h-3.5 w-3.5" />
        </button>

        <input
          type="range"
          min={0}
          max={duration || 1}
          step={0.1}
          value={Math.min(currentTime, duration || 1)}
          aria-label={t.playerBadge}
          onChange={(e) => {
            const next = Number(e.target.value)
            if (audioRef.current) {
              audioRef.current.currentTime = next
            }
            setCurrentTime(next)
          }}
          className="h-1.5 flex-1 cursor-pointer accent-secondary"
        />

        <span className="shrink-0 font-mono text-[10px] text-on-surface-variant">
          {formatClock(currentTime)} / {formatClock(duration)}
        </span>
      </div>
    </div>
  )
}
