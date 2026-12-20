import {
  Eye,
  EyeOff,
  Loader2,
  Play,
  SkipBack,
  SkipForward,
  Square
} from 'lucide-react'
import type {
  AppLanguage,
  GuidedListeningSession
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'
import { RealAudioPlayer, type ImportedRealAudio } from './RealAudioPlayer'

export type ListeningPlaybackRate = 1.0 | 0.85 | 0.75

const LISTENING_RATES: readonly ListeningPlaybackRate[] = [1.0, 0.85, 0.75]

interface DialogueListenPaneProps {
  language: AppLanguage
  session: GuidedListeningSession
  activeTurnIndex: number | null
  playingTurnIndex: number | null
  highlightedTurnIndex: number | null
  isLoadingAudio: boolean
  isPlayingAll: boolean
  isTranscriptVisible: boolean
  playbackRate: ListeningPlaybackRate
  onChangePlaybackRate: (rate: ListeningPlaybackRate) => void
  onToggleTranscriptVisible: () => void
  onPlayTurn: (index: number) => void
  onTogglePlayAll: () => void
  onPrevTurn: () => void
  onNextTurn: () => void
  importedAudio?: ImportedRealAudio | null
  onBeforePlayRealAudio?: () => void
}

export function DialogueListenPane({
  language,
  session,
  activeTurnIndex,
  playingTurnIndex,
  highlightedTurnIndex,
  isLoadingAudio,
  isPlayingAll,
  isTranscriptVisible,
  playbackRate,
  onChangePlaybackRate,
  onToggleTranscriptVisible,
  onPlayTurn,
  onTogglePlayAll,
  onPrevTurn,
  onNextTurn,
  importedAudio = null,
  onBeforePlayRealAudio
}: DialogueListenPaneProps) {
  const t = getTranslations(language).listening
  const totalWords = session.turns.reduce(
    (sum, turn) => sum + turn.text.split(/\s+/).filter(Boolean).length,
    0
  )

  return (
    <section className="flex min-h-0 flex-col justify-between gap-2.5 overflow-hidden rounded-2xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-xl lg:col-span-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-container-high/50 pb-2">
        <div className="flex items-center gap-2">
          <h2 className="text-xs font-semibold text-on-surface">{t.listenColumnTitle}</h2>
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono text-[10px] text-outline">
            {session.turns.length} {t.turnsSuffix} • {totalWords} {t.wordsSuffix}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleTranscriptVisible}
          className="flex items-center gap-1 rounded-lg bg-surface-container px-2 py-1 text-[10px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
        >
          {isTranscriptVisible ? (
            <EyeOff className="h-3 w-3" />
          ) : (
            <Eye className="h-3 w-3" />
          )}
          <span>{isTranscriptVisible ? t.hideTranscript : t.showTranscript}</span>
        </button>
      </div>

      {/* Real imported human audio player when available */}
      {importedAudio && (
        <RealAudioPlayer
          language={language}
          audio={importedAudio}
          playbackRate={playbackRate}
          onBeforePlay={onBeforePlayRealAudio}
        />
      )}

      {/* Turns list */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-0.5">
        {session.turns.map((turn, idx) => {
          const isTurnPlaying = playingTurnIndex === idx
          const isTurnHighlighted = !isTurnPlaying && highlightedTurnIndex === idx
          const isSelected = isTurnPlaying || activeTurnIndex === idx
          const isAltVoice = turn.voiceVariant === 'alt'

          let cardClass =
            'border-surface-container-high/80 bg-surface-container-lowest/90 hover:border-surface-container-highest'
          if (isTurnPlaying) {
            cardClass = 'border-primary/80 bg-surface-container shadow-md'
          } else if (isTurnHighlighted) {
            cardClass = 'border-secondary/75 bg-secondary-container/15 shadow-sm'
          } else if (isSelected) {
            cardClass = 'border-primary/40 bg-surface-container/60'
          }

          return (
            <div
              key={`${turn.speaker}-${idx}`}
              className={`flex flex-col gap-1.5 rounded-xl border p-2.5 transition-all ${cardClass}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPlayTurn(idx)}
                    aria-label={`${t.playTurn} ${idx + 1}`}
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-all ${
                      isTurnPlaying
                        ? 'bg-primary text-on-primary shadow'
                        : 'bg-surface-container text-primary hover:bg-primary/20'
                    }`}
                  >
                    {isTurnPlaying && isLoadingAudio ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : isTurnPlaying ? (
                      <Square className="h-3 w-3 fill-current" />
                    ) : (
                      <Play className="h-3 w-3 fill-current" />
                    )}
                  </button>

                  <span className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-[10px] font-semibold text-outline">
                    #{idx + 1}
                  </span>

                  <span
                    className={`text-[11px] font-semibold ${
                      isAltVoice ? 'text-secondary' : 'text-primary'
                    }`}
                  >
                    {turn.speaker}
                  </span>
                </div>

                {isTurnPlaying ? (
                  <div className="flex items-end gap-0.5" aria-hidden="true">
                    <span className="h-2 w-0.5 animate-pulse rounded-full bg-primary" />
                    <span className="h-3.5 w-0.5 animate-pulse rounded-full bg-secondary" />
                    <span className="h-2.5 w-0.5 animate-pulse rounded-full bg-primary" />
                    <span className="h-4 w-0.5 animate-pulse rounded-full bg-secondary" />
                  </div>
                ) : isTurnHighlighted ? (
                  <span className="rounded-full bg-secondary/20 px-2 py-0.5 font-mono text-[9px] font-semibold text-secondary">
                    {t.containsSnippetBadge}
                  </span>
                ) : null}
              </div>

              {isTranscriptVisible ? (
                <div className="pl-9">
                  <p className="text-xs leading-relaxed text-on-surface">{turn.text}</p>
                  <p className="mt-0.5 text-[11px] text-on-surface-variant">
                    {turn.translationPt}
                  </p>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 pl-9 font-mono text-xs tracking-widest text-outline/50 select-none">
                  <span>••••••••••••••</span>
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Bottom Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest px-3 py-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onPrevTurn}
            title={t.prevTurn}
            aria-label={t.prevTurn}
            className="rounded-lg bg-surface-container p-1.5 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            <SkipBack className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={onTogglePlayAll}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary shadow-sm transition-all hover:brightness-110"
          >
            {isPlayingAll ? (
              <Square className="h-3 w-3 fill-current" />
            ) : (
              <Play className="h-3 w-3 fill-current" />
            )}
            <span>
              {isPlayingAll
                ? `${t.playingAll} ${(activeTurnIndex ?? 0) + 1}/${session.turns.length}`
                : t.playAll}
            </span>
          </button>

          <button
            type="button"
            onClick={onNextTurn}
            title={t.nextTurn}
            aria-label={t.nextTurn}
            className="rounded-lg bg-surface-container p-1.5 text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
          >
            <SkipForward className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="flex items-center rounded-lg bg-surface-container p-0.5">
          {LISTENING_RATES.map((rate) => {
            const active = playbackRate === rate
            return (
              <button
                key={rate}
                type="button"
                onClick={() => onChangePlaybackRate(rate)}
                className={
                  active
                    ? 'rounded-md bg-primary px-2 py-0.5 font-mono text-[10px] font-semibold text-on-primary'
                    : 'rounded-md px-2 py-0.5 font-mono text-[10px] text-on-surface-variant hover:text-on-surface'
                }
              >
                {rate.toFixed(rate === 1 ? 1 : 2)}x
              </button>
            )
          })}
        </div>
      </div>
    </section>
  )
}
