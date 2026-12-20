import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Headphones,
  Loader2,
  RotateCcw,
  Square,
  Volume2,
  XCircle
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type {
  ActivityAttemptRecord,
  AppLanguage,
  ListeningComprehensionPayload
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'
import type { SupportedPlaybackRate } from '../../utils/audio-playback-sequence'
import { PlaybackRateSwitch } from '../audio/PlaybackRateSwitch'
import { AttemptHistoryPanel } from './AttemptHistoryPanel'

interface ListeningComprehensionStepProps {
  language: AppLanguage
  payload: ListeningComprehensionPayload
  attempts?: ActivityAttemptRecord[]
  isSpeaking: boolean
  isLoadingAudio?: boolean
  playbackRate: SupportedPlaybackRate
  isSubmitting: boolean
  hasNextStep: boolean
  onSpeakToggle: (text: string) => void
  onChangePlaybackRate: (rate: SupportedPlaybackRate) => void
  onSubmitAttempt: (
    score: number,
    selectedIndices: number[],
    correctCount: number
  ) => void
  onNextStep: () => void
}

export function ListeningComprehensionStep({
  language,
  payload,
  attempts = [],
  isSpeaking,
  isLoadingAudio = false,
  playbackRate,
  isSubmitting,
  hasNextStep,
  onSpeakToggle,
  onChangePlaybackRate,
  onSubmitAttempt,
  onNextStep
}: ListeningComprehensionStepProps) {
  const t = getTranslations(language).tracks
  const isPt = language === 'pt-BR'

  const latestAttempt =
    attempts[0]?.data.type === 'listening_comprehension' ? attempts[0].data : null

  const [selected, setSelected] = useState<Record<number, number>>(() => {
    if (!latestAttempt) return {}
    const restored: Record<number, number> = {}
    latestAttempt.selectedIndices.forEach((optIdx, qIdx) => {
      restored[qIdx] = optIdx
    })
    return restored
  })
  const [checked, setChecked] = useState<boolean>(Boolean(latestAttempt))
  const [revealText, setRevealText] = useState<boolean>(Boolean(latestAttempt))

  // Warm the listening comprehension audio clip immediately on mount
  useEffect(() => {
    void window.englishChecks
      .getOfflineAudio({ text: payload.audioText, accent: 'US', voiceVariant: 'default' })
      .catch(() => {})
  }, [payload.audioText])

  const allAnswered = payload.questions.every((_, idx) => selected[idx] !== undefined)

  let correctCount = 0
  payload.questions.forEach((question, idx) => {
    if (selected[idx] === question.correctIndex) {
      correctCount += 1
    }
  })
  const computedScore = Math.round((correctCount / payload.questions.length) * 100)

  const handleCheck = (): void => {
    if (!allAnswered || checked || isSubmitting) return
    const selectedIndices = payload.questions.map((_, idx) => selected[idx] ?? 0)
    setChecked(true)
    setRevealText(true)
    onSubmitAttempt(computedScore, selectedIndices, correctCount)
  }

  const handleRetry = (): void => {
    setSelected({})
    setChecked(false)
    setRevealText(false)
  }

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded bg-secondary/15 px-2 py-0.5 font-mono text-[11px] font-semibold text-secondary">
          <Headphones className="h-3.5 w-3.5" />
          <span>{t.stepLabels.listening_comprehension}</span>
        </span>

        <button
          type="button"
          onClick={() => setRevealText((prev) => !prev)}
          className="flex items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] text-on-surface-variant hover:bg-surface-container-high"
        >
          {revealText ? (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              <span>{isPt ? 'Ocultar texto' : 'Hide text'}</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" />
              <span>{isPt ? 'Revelar texto' : 'Show text'}</span>
            </>
          )}
        </button>
      </div>

      {/* Audio Player Card */}
      <div className="flex flex-col gap-3 rounded-2xl border border-surface-container-high bg-surface-container-lowest p-4">
        <p className="text-xs text-on-surface-variant">{payload.contextHintPt}</p>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            disabled={isLoadingAudio}
            onClick={() => onSpeakToggle(payload.audioText)}
            className="flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary shadow-sm transition-all hover:brightness-110 disabled:opacity-50"
          >
            {isLoadingAudio ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : isSpeaking ? (
              <Square className="h-3.5 w-3.5 fill-current" />
            ) : (
              <Volume2 className="h-3.5 w-3.5" />
            )}
            <span>
              {isLoadingAudio
                ? isPt
                  ? 'Gerando voz...'
                  : 'Synthesizing...'
                : isSpeaking
                  ? isPt
                    ? 'Parar Áudio'
                    : 'Stop Audio'
                  : t.listenNative}
            </span>
          </button>

          <PlaybackRateSwitch rate={playbackRate} onChange={onChangePlaybackRate} />
        </div>

        {revealText ? (
          <div className="flex flex-col gap-1 border-t border-surface-container-high/50 pt-2.5">
            <p className="text-sm font-medium leading-relaxed text-on-surface">
              “{payload.audioText}”
            </p>
            <p className="text-xs text-on-surface-variant">{payload.translationPt}</p>
            <p className="mt-1 rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] text-primary">
              {payload.connectedSpeechNotePt}
            </p>
          </div>
        ) : (
          <p className="font-mono text-[11px] text-outline">
            {isPt
              ? 'Ouça o áudio em General US sem legenda e responda às perguntas abaixo.'
              : 'Listen to the General US audio without captions and answer below.'}
          </p>
        )}
      </div>

      {/* Comprehension Questions */}
      <div className="flex flex-col gap-3">
        {payload.questions.map((question, qIdx) => {
          const picked = selected[qIdx] ?? null
          return (
            <div
              key={qIdx}
              className="flex flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5"
            >
              <div>
                <p className="text-xs font-semibold text-on-surface">
                  {qIdx + 1}. {question.promptEn}
                </p>
                {isPt && <p className="text-[11px] text-outline">{question.promptPt}</p>}
              </div>

              <div className="flex flex-col gap-1.5">
                {question.options.map((option, optIdx) => {
                  const isSelected = picked === optIdx
                  const isCorrect = optIdx === question.correctIndex

                  let style =
                    'border-surface-container-high bg-surface-container/60 text-on-surface-variant hover:border-primary/50 hover:text-on-surface'
                  if (!checked && isSelected) {
                    style = 'border-primary bg-primary/15 text-primary font-medium'
                  } else if (checked) {
                    if (isCorrect) {
                      style =
                        'border-secondary/70 bg-secondary-container/20 text-secondary font-medium'
                    } else if (isSelected) {
                      style = 'border-error/70 bg-error-container/25 text-error'
                    } else {
                      style =
                        'border-surface-container-high/40 bg-surface-container/30 text-outline'
                    }
                  }

                  return (
                    <button
                      key={option}
                      type="button"
                      disabled={checked}
                      onClick={() =>
                        setSelected((prev) => ({ ...prev, [qIdx]: optIdx }))
                      }
                      className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-all ${style}`}
                    >
                      <span>{option}</span>
                      {checked && isCorrect && (
                        <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-secondary" />
                      )}
                      {checked && isSelected && !isCorrect && (
                        <XCircle className="h-3.5 w-3.5 shrink-0 text-error" />
                      )}
                    </button>
                  )
                })}
              </div>

              {checked && (
                <p className="rounded-lg bg-surface-container px-2.5 py-1.5 text-[11px] text-on-surface-variant">
                  {question.explanationPt}
                </p>
              )}
            </div>
          )
        })}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        {checked ? (
          <div className="flex items-center gap-2">
            <span className="rounded-lg bg-secondary/15 px-2.5 py-1 font-mono text-xs font-bold text-secondary">
              {computedScore}% ({correctCount}/{payload.questions.length})
            </span>
            <button
              type="button"
              onClick={handleRetry}
              className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1.5 text-xs font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isPt ? 'Refazer' : 'Retry'}</span>
            </button>
          </div>
        ) : (
          <span />
        )}

        <div className="flex items-center gap-2">
          {!checked ? (
            <button
              type="button"
              disabled={!allAnswered || isSubmitting}
              onClick={handleCheck}
              className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t.checkListeningBtn}
            </button>
          ) : (
            hasNextStep && (
              <button
                type="button"
                onClick={onNextStep}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
              >
                <span>{t.nextStep}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )
          )}
        </div>
      </div>

      <AttemptHistoryPanel language={language} attempts={attempts} />
    </div>
  )
}
