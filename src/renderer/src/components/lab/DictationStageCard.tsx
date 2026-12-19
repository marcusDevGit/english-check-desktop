import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Headphones,
  Loader2,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2
} from 'lucide-react'
import type {
  AppLanguage,
  DictationErrorCause,
  ExplainDictationResponse,
  PracticeItem
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'
import type { SupportedPlaybackRate } from '../../utils/audio-playback-sequence'
import type { DictationEvaluationResult } from '../../utils/dictation-diff'
import { PlaybackRateSwitch } from '../audio/PlaybackRateSwitch'
import { DictationReflectionPanel } from './DictationReflectionPanel'

interface DictationStageCardProps {
  language: AppLanguage
  item: PracticeItem | null
  playbackRate: SupportedPlaybackRate
  onChangePlaybackRate: (rate: SupportedPlaybackRate) => void
  isSpeaking: boolean
  isLoadingAudio: boolean
  playCount: number
  activeVoiceLabel: string | null
  transcriptInput: string
  onChangeTranscriptInput: (value: string) => void
  isRevealed: boolean
  result: DictationEvaluationResult | null
  selectedErrorCause: DictationErrorCause | null
  onSelectErrorCause: (cause: DictationErrorCause | null) => void
  onSaveToPhrasebook: (payload: {
    phrase: string
    ipa?: string | null
    meaningPt?: string | null
  }) => Promise<'saved' | 'exists' | 'error'>
  aiExplanation: ExplainDictationResponse | null
  isExplainingAi: boolean
  onToggleSpeak: () => void
  onSpeakWord: (word: string) => void
  onCheckDictation: () => void
  onRevealAnswer: () => void
  onRetry: () => void
  onExplainWithAi: () => void
  onNextExercise: () => void
}

function cleanWordForSpeech(raw: string): string {
  return raw.replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '').trim()
}

export function DictationStageCard({
  language,
  item,
  playbackRate,
  onChangePlaybackRate,
  isSpeaking,
  isLoadingAudio,
  playCount,
  activeVoiceLabel,
  transcriptInput,
  onChangeTranscriptInput,
  isRevealed,
  result,
  selectedErrorCause,
  onSelectErrorCause,
  onSaveToPhrasebook,
  aiExplanation,
  isExplainingAi,
  onToggleSpeak,
  onSpeakWord,
  onCheckDictation,
  onRevealAnswer,
  onRetry,
  onExplainWithAi,
  onNextExercise
}: DictationStageCardProps) {
  const t = getTranslations(language).lab
  const showSolution = Boolean(result || isRevealed)
  const canCheck = Boolean(item && transcriptInput.trim().length > 0)

  const scoreTone =
    result && result.score >= 85
      ? 'bg-secondary-container/25 text-secondary border-secondary/30'
      : result && result.score >= 60
        ? 'bg-tertiary-container/20 text-tertiary border-tertiary/30'
        : 'bg-error-container/25 text-error border-error/30'

  return (
    <section className="relative z-10 flex w-full flex-1 flex-col justify-between gap-3 overflow-hidden rounded-2xl border border-surface-container-high bg-surface-container-low p-4 shadow-xl">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-secondary to-transparent opacity-80" />

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="flex items-center gap-1.5 rounded-full bg-secondary/15 px-2.5 py-0.5 text-[10px] font-semibold text-secondary">
            <Headphones className="h-3 w-3" />
            <span>{t.dictationBadge}</span>
          </span>
          {item?.category && (
            <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono text-[10px] text-outline">
              {item.category}
            </span>
          )}
          <span className="font-mono text-[10px] text-outline">
            {playCount} {playCount === 1 ? t.dictationPlaySingular : t.dictationPlayPlural}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {activeVoiceLabel && (
            <span className="hidden font-mono text-[10px] text-outline sm:inline">
              {activeVoiceLabel}
            </span>
          )}
          {!showSolution && item && (
            <button
              type="button"
              onClick={onRevealAnswer}
              className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <Eye className="h-3 w-3" />
              <span>{t.revealText}</span>
            </button>
          )}
        </div>
      </div>

      {/* Audio player bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-surface-container-high/80 bg-surface-container-lowest/90 p-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            disabled={!item || isLoadingAudio}
            onClick={onToggleSpeak}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-md transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isLoadingAudio ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : isSpeaking ? (
              <Square className="h-4 w-4 fill-current" />
            ) : (
              <Play className="h-4 w-4 fill-current" />
            )}
            <span>
              {isLoadingAudio
                ? t.loadingAudio
                : isSpeaking
                  ? t.stopNative
                  : t.dictationListenUs}
            </span>
          </button>

          <PlaybackRateSwitch
            rate={playbackRate}
            onChange={onChangePlaybackRate}
          />
        </div>

        <span className="text-[11px] text-on-surface-variant">
          {t.dictationBlindHint}
        </span>
      </div>

      {/* Transcription input */}
      <div className="flex flex-col gap-2">
        <label
          htmlFor="dictation-transcript-input"
          className="text-[11px] font-medium text-on-surface-variant"
        >
          {t.dictationInputLabel}
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="dictation-transcript-input"
            type="text"
            value={transcriptInput}
            onChange={(e) => onChangeTranscriptInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && canCheck) {
                e.preventDefault()
                onCheckDictation()
              }
            }}
            placeholder={t.dictationPlaceholder}
            className="min-w-0 flex-1 rounded-xl border border-surface-container-high bg-surface-container-lowest px-3.5 py-2.5 text-sm text-on-surface placeholder:text-outline/60 focus:border-primary focus:outline-none"
          />

          <button
            type="button"
            disabled={!canCheck}
            onClick={onCheckDictation}
            className="flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-secondary-container px-4 py-2.5 text-xs font-semibold text-on-secondary-container shadow-sm transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>{t.dictationCheckBtn}</span>
          </button>
        </div>
      </div>

      {/* Evaluation & Solution */}
      {showSolution && item && (
        <div className="flex min-h-0 flex-1 flex-col gap-2.5 overflow-y-auto rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5">
          {result && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-lg border px-2.5 py-0.5 font-mono text-xs font-bold ${scoreTone}`}
                >
                  {result.score}%
                </span>
                <span className="font-mono text-[11px] text-on-surface-variant">
                  {result.correctCount}/{result.expectedCount} {t.dictationWordsMatched}
                </span>
                {result.isExact && (
                  <span className="text-[11px] font-semibold text-secondary">
                    {t.dictationExactMatch}
                  </span>
                )}
              </div>

              {(!result.isExact || selectedErrorCause === 'meaning_comprehension') && (
                <button
                  type="button"
                  disabled={isExplainingAi}
                  onClick={onExplainWithAi}
                  className="flex items-center gap-1.5 rounded-lg bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/25 disabled:opacity-50"
                >
                  {isExplainingAi ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isExplainingAi ? t.dictationExplainingAi : t.dictationExplainAi}
                  </span>
                </button>
              )}
            </div>
          )}

          {/* Word-by-word visual diff */}
          {result && result.tokens.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 py-1">
              {result.tokens.map((token, idx) => {
                if (token.kind === 'correct') {
                  const speakable = cleanWordForSpeech(token.expected)
                  return (
                    <button
                      key={`c-${idx}-${token.expected}`}
                      type="button"
                      onClick={() => speakable && onSpeakWord(speakable)}
                      title={`${t.speakWordHint}: ${speakable}`}
                      className="group flex items-center gap-1 rounded-md bg-secondary/15 px-2 py-1 text-xs font-medium text-secondary transition-colors hover:bg-secondary/25"
                    >
                      <Volume2 className="h-2.5 w-2.5 opacity-60 group-hover:opacity-100" />
                      <span>{token.expected}</span>
                    </button>
                  )
                }

                if (token.kind === 'missing') {
                  const speakable = cleanWordForSpeech(token.expected)
                  return (
                    <button
                      key={`m-${idx}-${token.expected}`}
                      type="button"
                      onClick={() => speakable && onSpeakWord(speakable)}
                      title={`${t.dictationLegendMissing}: ${token.expected}`}
                      className="group flex items-center gap-1 rounded-md border border-dashed border-tertiary/50 bg-tertiary-container/20 px-2 py-1 text-xs font-semibold text-tertiary transition-colors hover:bg-tertiary-container/30"
                    >
                      <Volume2 className="h-2.5 w-2.5 opacity-70 group-hover:opacity-100" />
                      <span>+{token.expected}</span>
                    </button>
                  )
                }

                if (token.kind === 'extra') {
                  return (
                    <span
                      key={`e-${idx}-${token.actual}`}
                      title={t.dictationLegendExtra}
                      className="rounded-md bg-error-container/25 px-2 py-1 text-xs font-medium text-error line-through"
                    >
                      {token.actual}
                    </span>
                  )
                }

                const speakable = cleanWordForSpeech(token.expected)
                return (
                  <button
                    key={`s-${idx}-${token.expected}`}
                    type="button"
                    onClick={() => speakable && onSpeakWord(speakable)}
                    title={`${t.speakWordHint}: ${speakable}`}
                    className="group flex items-center gap-1 rounded-md bg-error-container/20 px-2 py-1 text-xs transition-colors hover:bg-error-container/30"
                  >
                    <span className="text-error line-through">{token.actual}</span>
                    <span className="text-outline">→</span>
                    <span className="font-semibold text-tertiary">{token.expected}</span>
                    <Volume2 className="h-2.5 w-2.5 text-tertiary opacity-70 group-hover:opacity-100" />
                  </button>
                )
              })}
            </div>
          )}

          {/* Reference sentence, IPA, and hints */}
          <div className="flex flex-col gap-1 border-t border-surface-container-high/50 pt-2">
            <p className="text-sm font-semibold text-on-surface">
              “{item.sentence}”
            </p>
            <p className="font-mono text-[11px] text-primary">{item.ipa}</p>
            {item.promptPt && (
              <p className="text-[11px] text-on-surface-variant">{item.promptPt}</p>
            )}
            {item.contrastHint && (
              <p className="mt-1 rounded-lg bg-surface-container px-2.5 py-1.5 text-[11px] text-on-surface-variant">
                {item.contrastHint}
              </p>
            )}
          </div>

          {/* Optional AI connected-speech explanation */}
          {aiExplanation && (
            <div className="flex flex-col gap-1 rounded-lg border border-primary/25 bg-primary/10 p-2.5 text-[11px] text-on-surface">
              <span className="font-mono text-[9px] font-semibold tracking-wider text-primary uppercase">
                {t.dictationAiTitle}
              </span>
              <p className="leading-relaxed text-on-surface-variant">
                {aiExplanation.explanationPt}
              </p>
              <p className="font-medium text-primary">
                {aiExplanation.listeningTipPt}
              </p>
            </div>
          )}

          {/* Error-cause self-classification & Phrasebook shortcuts */}
          {result && (
            <DictationReflectionPanel
              key={item.sentence}
              language={language}
              item={item}
              result={result}
              selectedCause={selectedErrorCause}
              onSelectCause={onSelectErrorCause}
              onSaveToPhrasebook={onSaveToPhrasebook}
            />
          )}

          {/* Legend & Next actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-surface-container-high/50 pt-2">
            <div className="flex flex-wrap items-center gap-3 text-[10px] text-outline">
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
                {t.accurate}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-tertiary" />
                {t.dictationLegendMissing}
              </span>
              <span className="flex items-center gap-1">
                <span className="h-1.5 w-1.5 rounded-full bg-error" />
                {t.dictationLegendExtra}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onRetry}
                className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1.5 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
              >
                <RotateCcw className="h-3 w-3" />
                <span>{t.retry}</span>
              </button>

              <button
                type="button"
                onClick={onNextExercise}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-[11px] font-semibold text-on-primary shadow-sm transition-all hover:brightness-110"
              >
                <span>{t.nextSentence}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
