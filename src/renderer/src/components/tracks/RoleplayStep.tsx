import {
  Award,
  CheckCircle2,
  Eye,
  Headphones,
  Loader2,
  MessageSquare,
  Mic,
  RotateCcw,
  Send,
  Sparkles,
  Square,
  Volume2
} from 'lucide-react'
import { useState } from 'react'
import type {
  ActivityAttemptRecord,
  ActivityPayload,
  AppLanguage,
  RoleplayChatItem,
  RoleplayListeningCheck
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'
import type { SupportedPlaybackRate } from '../../utils/audio-playback-sequence'
import { PlaybackRateSwitch } from '../audio/PlaybackRateSwitch'
import { AttemptHistoryPanel } from './AttemptHistoryPanel'
import { PlaybackRecordingButton } from './PlaybackRecordingButton'

type RoleplayPayload = Extract<ActivityPayload, { type: 'roleplay' }>

interface RoleplayStepProps {
  language: AppLanguage
  payload: RoleplayPayload
  attempts?: ActivityAttemptRecord[]
  history: RoleplayChatItem[]
  achievedObjectives: string[]
  isRecording: boolean
  isPlayingRecording: boolean
  hasRecording: boolean
  isSubmitting: boolean
  onSpeakLine: (text: string) => void
  onToggleRecording: () => void
  onTogglePlayback: () => void
  onSendTextTurn: (message: string) => void
  onSendVoiceTurn: () => void
  onFinishRoleplay: () => void
  onRestartRoleplay?: () => void
  activeListeningMode?: boolean
  playbackRate?: SupportedPlaybackRate
  onChangePlaybackRate?: (rate: SupportedPlaybackRate) => void
  revealedAssistantIndices?: number[]
  onRevealAssistantTurn?: (turnIndex: number) => void
  listeningChecksByTurn?: Record<number, RoleplayListeningCheck>
  selectedCheckpointAnswers?: Record<number, number>
  onAnswerCheckpoint?: (turnIndex: number, optionIndex: number) => void
  isLoadingAudio?: boolean
  isSpeakingAudio?: boolean
  activeSpeakingLine?: string | null
  onStopSpeaking?: () => void
}

export function RoleplayStep({
  language,
  payload,
  attempts = [],
  history,
  achievedObjectives,
  isRecording,
  isPlayingRecording,
  hasRecording,
  isSubmitting,
  onSpeakLine,
  onToggleRecording,
  onTogglePlayback,
  onSendTextTurn,
  onSendVoiceTurn,
  onFinishRoleplay,
  onRestartRoleplay,
  activeListeningMode = false,
  playbackRate,
  onChangePlaybackRate,
  revealedAssistantIndices = [],
  onRevealAssistantTurn,
  listeningChecksByTurn = {},
  selectedCheckpointAnswers = {},
  onAnswerCheckpoint,
  isLoadingAudio = false,
  isSpeakingAudio = false,
  activeSpeakingLine = null,
  onStopSpeaking
}: RoleplayStepProps) {
  const translations = getTranslations(language)
  const t = translations.tracks
  const tLab = translations.lab
  const tRoleplay = translations.roleplay
  const isPt = language === 'pt-BR'
  const [inputText, setInputText] = useState('')

  let lastAssistantIndex = -1
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].role === 'assistant') {
      lastAssistantIndex = i
      break
    }
  }

  const handleSubmitText = (): void => {
    const trimmed = inputText.trim()
    if (!trimmed || isSubmitting) return
    onSendTextTurn(trimmed)
    setInputText('')
  }

  return (
    <div className="mx-auto flex h-full max-w-4xl flex-col gap-3">
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3 md:col-span-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-primary" />
            <span className="text-xs font-semibold text-on-surface">
              {payload.persona}
            </span>
          </div>
          <p className="mt-1 text-[11px] text-on-surface-variant">{payload.scenario}</p>
        </div>

        <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
          <p className="font-mono text-[10px] uppercase text-outline">
            {t.objectivesLabel}
          </p>
          <ul className="mt-1.5 space-y-1">
            {payload.objectives.map((obj) => {
              const done = achievedObjectives.includes(obj)
              return (
                <li
                  key={obj}
                  className={`flex items-start gap-1.5 text-[11px] ${
                    done ? 'font-medium text-secondary' : 'text-on-surface-variant'
                  }`}
                >
                  <CheckCircle2
                    className={`mt-0.5 h-3 w-3 shrink-0 ${
                      done ? 'text-secondary' : 'text-outline/40'
                    }`}
                  />
                  <span>{obj}</span>
                </li>
              )
            })}
          </ul>
        </div>
      </div>

      <div className="min-h-[180px] flex-1 space-y-2.5 overflow-y-auto rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
        {history.map((msg, idx) => {
          const isAssistant = msg.role === 'assistant'
          const isHiddenCaption =
            isAssistant &&
            activeListeningMode &&
            !revealedAssistantIndices.includes(idx)
          const isLatestAssistant = idx === lastAssistantIndex
          const isLineLoading = Boolean(
            isAssistant && isLoadingAudio && activeSpeakingLine === msg.content
          )
          const isLineSpeaking = Boolean(
            isAssistant && isSpeakingAudio && activeSpeakingLine === msg.content
          )
          const check = isAssistant ? listeningChecksByTurn[idx] : undefined
          const selectedAnswer = selectedCheckpointAnswers[idx]
          const showCheckpoint =
            Boolean(activeListeningMode && check) &&
            (isLatestAssistant || selectedAnswer !== undefined)

          return (
            <div
              key={idx}
              className={`flex flex-col gap-1.5 ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-3 py-2 text-xs leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container text-on-surface'
                }`}
              >
                {isHiddenCaption ? (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-primary">
                      <Headphones className="h-3 w-3" />
                      <span>{tRoleplay.activeListeningBadge}</span>
                    </div>
                    <p className="text-[11px] text-on-surface-variant">
                      {tRoleplay.activeListeningHiddenHint}
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if ((isLineLoading || isLineSpeaking) && onStopSpeaking) {
                            onStopSpeaking()
                          } else {
                            onSpeakLine(msg.content)
                          }
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-primary/15 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/25"
                      >
                        {isLineLoading ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : isLineSpeaking ? (
                          <Square className="h-3 w-3 fill-current" />
                        ) : (
                          <Volume2 className="h-3.5 w-3.5" />
                        )}
                        <span>
                          {isLineLoading
                            ? tLab.loadingAudio
                            : isLineSpeaking
                              ? tLab.stopNative
                              : t.listenNative}
                        </span>
                      </button>

                      {playbackRate && onChangePlaybackRate && (
                        <PlaybackRateSwitch
                          rate={playbackRate}
                          onChange={onChangePlaybackRate}
                        />
                      )}

                      {onRevealAssistantTurn && (
                        <button
                          type="button"
                          onClick={() => onRevealAssistantTurn(idx)}
                          className="inline-flex items-center gap-1 rounded-lg bg-surface-container-high px-2 py-1 text-[10px] font-medium text-on-surface-variant hover:text-on-surface"
                        >
                          <Eye className="h-3 w-3" />
                          <span>{tRoleplay.revealCaption}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <>
                    <p>{msg.content}</p>
                    {isAssistant && (
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if ((isLineLoading || isLineSpeaking) && onStopSpeaking) {
                              onStopSpeaking()
                            } else {
                              onSpeakLine(msg.content)
                            }
                          }}
                          className="inline-flex items-center gap-1 text-[10px] text-primary hover:underline"
                        >
                          {isLineLoading ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : isLineSpeaking ? (
                            <Square className="h-2.5 w-2.5 fill-current" />
                          ) : (
                            <Volume2 className="h-3 w-3" />
                          )}
                          <span>
                            {isLineLoading
                              ? tLab.loadingAudio
                              : isLineSpeaking
                                ? tLab.stopNative
                                : t.listenNative}
                          </span>
                        </button>

                        {isLatestAssistant && playbackRate && onChangePlaybackRate && (
                          <PlaybackRateSwitch
                            rate={playbackRate}
                            onChange={onChangePlaybackRate}
                          />
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>

              {showCheckpoint && check && (
                <div className="w-full max-w-[85%] rounded-xl border border-primary/25 bg-surface-container/60 p-2.5">
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-wide text-primary">
                    {tRoleplay.checkpointTitle}
                  </p>
                  <p className="mt-1 text-[11px] font-medium text-on-surface">
                    {check.questionPt}
                  </p>
                  <div className="mt-2 flex flex-col gap-1.5">
                    {check.options.map((option, optIdx) => {
                      const answered = selectedAnswer !== undefined
                      const isChosen = selectedAnswer === optIdx
                      const isCorrect = optIdx === check.correctIndex

                      let style =
                        'border-surface-container-high bg-surface-container-lowest text-on-surface-variant hover:border-primary/50 hover:text-on-surface'
                      if (answered) {
                        if (isCorrect) {
                          style =
                            'border-secondary/60 bg-secondary/15 font-medium text-secondary'
                        } else if (isChosen) {
                          style = 'border-error/60 bg-error-container/20 text-error'
                        } else {
                          style =
                            'border-surface-container-high/50 bg-surface-container-lowest/60 text-outline'
                        }
                      }

                      return (
                        <button
                          key={optIdx}
                          type="button"
                          disabled={answered}
                          onClick={() => onAnswerCheckpoint?.(idx, optIdx)}
                          className={`rounded-lg border px-2.5 py-1.5 text-left text-[11px] transition-colors ${style}`}
                        >
                          {option}
                        </button>
                      )
                    })}
                  </div>
                  {selectedAnswer !== undefined && (
                    <p
                      className={`mt-1.5 text-[10px] font-medium ${
                        selectedAnswer === check.correctIndex
                          ? 'text-secondary'
                          : 'text-tertiary'
                      }`}
                    >
                      {selectedAnswer === check.correctIndex
                        ? tRoleplay.checkpointCorrect
                        : tRoleplay.checkpointWrong}
                    </p>
                  )}
                </div>
              )}

              {msg.feedback && (
                <p className="max-w-[85%] text-[10px] text-outline">💡 {msg.feedback}</p>
              )}
            </div>
          )
        })}
      </div>

      <div className="flex flex-wrap gap-1.5">
        {payload.starterChips.map((chip) => (
          <button
            key={chip}
            type="button"
            onClick={() => setInputText(`${chip} `)}
            className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-2.5 py-1 text-[11px] text-on-surface-variant hover:border-primary/50 hover:text-primary"
          >
            + {chip}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleSubmitText()
          }}
          placeholder={
            isPt
              ? 'Responda em inglês ou grave sua fala pelo microfone...'
              : 'Reply in English or record your response with the mic...'
          }
          className="min-w-[220px] flex-1 rounded-xl border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface outline-none focus:border-primary"
        />

        <button
          type="button"
          disabled={isSubmitting || !inputText.trim()}
          onClick={handleSubmitText}
          className="flex items-center gap-1 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-on-primary disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" />
          <span>{t.sendTurn}</span>
        </button>

        <button
          type="button"
          onClick={onToggleRecording}
          className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold ${
            isRecording
              ? 'animate-pulse bg-error text-on-error'
              : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high'
          }`}
        >
          {isRecording ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
        </button>

        {hasRecording && !isRecording && (
          <>
            <PlaybackRecordingButton
              language={language}
              isPlaying={isPlayingRecording}
              onToggle={onTogglePlayback}
            />

            <button
              type="button"
              disabled={isSubmitting}
              onClick={onSendVoiceTurn}
              className="flex items-center gap-1 rounded-xl bg-secondary-container px-3 py-2 text-xs font-semibold text-on-secondary-container"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>{t.sendVoiceTurn}</span>
            </button>
          </>
        )}

        {history.some((m) => m.role === 'user') && (
          <>
            <button
              type="button"
              disabled={isSubmitting}
              onClick={onFinishRoleplay}
              className="flex items-center gap-1 rounded-xl border border-secondary/50 bg-secondary-container/25 px-3.5 py-2 text-xs font-semibold text-secondary hover:bg-secondary-container/40"
            >
              <Award className="h-3.5 w-3.5" />
              <span>{t.finishRoleplay}</span>
            </button>

            {onRestartRoleplay && (
              <button
                type="button"
                disabled={isSubmitting}
                onClick={onRestartRoleplay}
                className="flex items-center gap-1 rounded-xl bg-surface-container px-3 py-2 text-xs font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.restartRoleplayBtn}</span>
              </button>
            )}
          </>
        )}
      </div>

      <AttemptHistoryPanel language={language} attempts={attempts} />
    </div>
  )
}
