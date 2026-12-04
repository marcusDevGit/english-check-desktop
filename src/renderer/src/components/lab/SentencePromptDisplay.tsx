import { Eye, Loader2, Play, Repeat, Send, Square } from 'lucide-react'
import type { PracticeItem } from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'
import type { SupportedPlaybackRate } from '../../utils/audio-playback-sequence'
import { PlaybackRateSwitch } from '../audio/PlaybackRateSwitch'

interface SentencePromptDisplayProps {
  item: PracticeItem | null
  playbackRate: SupportedPlaybackRate
  onChangePlaybackRate: (rate: SupportedPlaybackRate) => void
  isSpeaking: boolean
  isLoadingAudio?: boolean
  isLooping?: boolean
  onToggleLoop?: () => void
  onToggleSpeak: () => void
  isSentenceHidden: boolean
  onToggleHideSentence: () => void
  recallAnswer: string
  onChangeRecallAnswer: (value: string) => void
  isEvaluatingRecall: boolean
  onEvaluateRecall: () => void
  t: Translations['lab']
  tTracks: Translations['tracks']
}

export function SentencePromptDisplay({
  item,
  playbackRate,
  onChangePlaybackRate,
  isSpeaking,
  isLoadingAudio = false,
  isLooping = false,
  onToggleLoop,
  onToggleSpeak,
  isSentenceHidden,
  onToggleHideSentence,
  recallAnswer,
  onChangeRecallAnswer,
  isEvaluatingRecall,
  onEvaluateRecall,
  t,
  tTracks
}: SentencePromptDisplayProps) {
  const isActiveRecall = item?.activityType === 'active_recall'

  return (
    <div className="flex flex-col gap-1.5">
      {isSentenceHidden && item ? (
        isActiveRecall && item.promptPt ? (
          <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-surface-container-lowest/90 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold text-primary uppercase">
                {t.recallTitle}
              </span>
              {item.contrastHint && (
                <span className="font-mono text-[10px] text-tertiary">
                  {item.contrastHint}
                </span>
              )}
            </div>
            <p className="text-base leading-snug font-semibold text-on-surface">
              “{item.promptPt}”
            </p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={recallAnswer}
                onChange={(e) => onChangeRecallAnswer(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    onEvaluateRecall()
                  }
                }}
                placeholder={t.recallPlaceholder}
                className="min-w-0 flex-1 rounded-lg border border-surface-container-high bg-surface-container px-3 py-1.5 text-xs text-on-surface placeholder:text-outline/60 focus:border-primary focus:outline-none"
              />
              <button
                type="button"
                disabled={!recallAnswer.trim() || isEvaluatingRecall}
                onClick={onEvaluateRecall}
                className="flex shrink-0 items-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Send className="h-3 w-3" />
                <span>{isEvaluatingRecall ? t.evaluatingRecall : t.evaluateRecall}</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-dashed border-primary/35 bg-surface-container-lowest/80 px-3 py-2.5">
            <span className="text-xs text-on-surface-variant">{t.shadowingHiddenHint}</span>
            <button
              type="button"
              onClick={onToggleHideSentence}
              className="flex shrink-0 items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-primary hover:bg-surface-container-high"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>{t.revealText}</span>
            </button>
          </div>
        )
      ) : (
        <h1 className="text-lg leading-snug font-semibold tracking-tight text-on-surface lg:text-xl">
          {item ? `“${item.sentence}”` : t.loadingDrills}
        </h1>
      )}

      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-container-lowest/80 px-2.5 py-1.5 font-mono text-xs text-on-surface-variant shadow-inner">
        <span className="text-[11px] text-outline select-none">IPA:</span>
        <span className="text-primary/95">
          {isSentenceHidden ? '••••••••••' : (item?.ipa ?? '/.../')}
        </span>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            disabled={!item || isLoadingAudio}
            onClick={onToggleSpeak}
            className="flex items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1 font-sans text-[11px] font-medium text-primary transition-colors hover:bg-surface-container-high disabled:opacity-40"
          >
            {isLoadingAudio ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : isSpeaking ? (
              <Square className="h-3 w-3 fill-current" />
            ) : (
              <Play className="h-3 w-3 fill-current" />
            )}
            <span>
              {isLoadingAudio
                ? t.loadingAudio
                : isSpeaking
                  ? t.stopNative
                  : t.listenNative}
            </span>
          </button>

          {onToggleLoop && (
            <button
              type="button"
              disabled={!item}
              onClick={onToggleLoop}
              title={t.loopShadowing}
              aria-pressed={isLooping}
              className={
                isLooping
                  ? 'flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/15 px-2 py-1 font-sans text-[11px] font-semibold text-primary transition-colors disabled:opacity-40'
                  : 'flex items-center gap-1 rounded-lg bg-surface-container px-2 py-1 font-sans text-[11px] font-medium text-outline transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:opacity-40'
              }
            >
              <Repeat className="h-3 w-3" />
              <span>Loop</span>
            </button>
          )}

          <PlaybackRateSwitch rate={playbackRate} onChange={onChangePlaybackRate} />
        </div>
      </div>

      {!isSentenceHidden && (item?.promptPt || item?.contrastHint) && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[11px] text-on-surface-variant">
          {item.promptPt && (
            <span>
              <span className="font-mono text-[10px] text-outline">
                {tTracks.contextPtLabel}{' '}
              </span>
              {item.promptPt}
            </span>
          )}
          {item.contrastHint && (
            <span className="text-tertiary/90">
              <span className="font-mono text-[10px] text-outline">
                {tTracks.contrastLabel}{' '}
              </span>
              {item.contrastHint}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
