import {
  ArrowRight,
  Award,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Loader2,
  Square,
  Volume2,
  XCircle
} from 'lucide-react'
import { useState } from 'react'
import {
  computeGuidedListeningScore,
  findExpressionTurnIndex,
  type AppLanguage,
  type GuidedListeningChunk,
  type GuidedListeningQuestion,
  type GuidedListeningSession,
  type VoiceVariant
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'

export type GuidedListeningStepId =
  | 'context'
  | 'main_idea'
  | 'details'
  | 'chunks'
  | 'transcript'

const STEP_ORDER: readonly GuidedListeningStepId[] = [
  'context',
  'main_idea',
  'details',
  'chunks',
  'transcript'
]

interface GuidedApplyPaneProps {
  language: AppLanguage
  session: GuidedListeningSession
  activeStep: GuidedListeningStepId
  onSelectStep: (step: GuidedListeningStepId) => void
  mainIdeaSelection: number | null
  onSelectMainIdea: (optionIndex: number) => void
  detailSelections: Record<number, number>
  onSelectDetail: (questionIndex: number, optionIndex: number) => void
  isCompleted: boolean
  playingTurnIndex: number | null
  activeSnippetKey: string | null
  isLoadingAudio: boolean
  chunkPrefetchProgress: { ready: number; total: number } | null
  onPlayTurn: (turnIndex: number) => void
  onSpeakSnippet: (
    snippetKey: string,
    text: string,
    voiceVariant?: VoiceVariant,
    relatedTurnIndex?: number | null
  ) => void
  onSaveToPhrasebook: (phrase: string, meaningPt: string) => Promise<boolean>
  onCompleteSession: (score: number) => void
  onChooseAnother: () => void
}

function QuestionBlock({
  badge,
  badgeClass,
  question,
  language,
  selectedIndex,
  onSelect
}: {
  badge: string
  badgeClass: string
  question: GuidedListeningQuestion
  language: AppLanguage
  selectedIndex: number | null
  onSelect: (index: number) => void
}) {
  const answered = selectedIndex !== null

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
      <div className="flex flex-col gap-0.5">
        <span className={`font-mono text-[10px] font-semibold uppercase ${badgeClass}`}>
          {badge}
        </span>
        <p className="text-xs font-semibold text-on-surface">{question.promptEn}</p>
        {language === 'pt-BR' && (
          <p className="text-[11px] text-outline">{question.promptPt}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        {question.options.map((option, idx) => {
          const isPicked = selectedIndex === idx
          const isCorrect = idx === question.correctIndex

          let borderStyle =
            'border-surface-container-high bg-surface-container/60 text-on-surface-variant hover:border-primary/50 hover:text-on-surface'
          if (answered) {
            if (isCorrect) {
              borderStyle =
                'border-secondary/60 bg-secondary-container/20 text-secondary font-medium'
            } else if (isPicked) {
              borderStyle = 'border-error/60 bg-error-container/25 text-error'
            } else {
              borderStyle = 'border-surface-container-high/40 bg-surface-container/30 text-outline'
            }
          }

          return (
            <button
              key={`${idx}-${option}`}
              type="button"
              onClick={() => onSelect(idx)}
              className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-all ${borderStyle}`}
            >
              <span>{option}</span>
              {answered && isCorrect && (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-secondary" />
              )}
              {answered && isPicked && !isCorrect && (
                <XCircle className="h-3.5 w-3.5 shrink-0 text-error" />
              )}
            </button>
          )
        })}
      </div>

      {answered && (
        <p className="rounded-lg bg-surface-container px-2.5 py-2 text-[11px] leading-relaxed text-on-surface-variant">
          {question.explanationPt}
        </p>
      )}
    </div>
  )
}

export function GuidedApplyPane({
  language,
  session,
  activeStep,
  onSelectStep,
  mainIdeaSelection,
  onSelectMainIdea,
  detailSelections,
  onSelectDetail,
  isCompleted,
  playingTurnIndex,
  activeSnippetKey,
  isLoadingAudio,
  chunkPrefetchProgress,
  onPlayTurn,
  onSpeakSnippet,
  onSaveToPhrasebook,
  onCompleteSession,
  onChooseAnother
}: GuidedApplyPaneProps) {
  const translations = getTranslations(language)
  const t = translations.listening
  const tPhrasebook = translations.phrasebook
  const [savedItems, setSavedItems] = useState<Record<string, boolean>>({})
  const [selectedChunk, setSelectedChunk] = useState<{
    chunk: GuidedListeningChunk
    voiceVariant: VoiceVariant
    turnIndex: number
    snippetKey: string
  } | null>(null)

  const scoreSummary = computeGuidedListeningScore(
    session,
    mainIdeaSelection,
    detailSelections
  )

  const handleSave = async (phrase: string, meaningPt: string): Promise<void> => {
    const ok = await onSaveToPhrasebook(phrase, meaningPt)
    if (ok) {
      setSavedItems((prev) => ({ ...prev, [phrase]: true }))
    }
  }

  return (
    <section className="flex min-h-0 flex-col justify-between gap-2.5 overflow-hidden rounded-2xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-xl lg:col-span-7">
      {/* 5-step Stepper */}
      <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto border-b border-surface-container-high/50 pb-2">
        {STEP_ORDER.map((stepId, index) => {
          const active = activeStep === stepId
          return (
            <button
              key={stepId}
              type="button"
              onClick={() => onSelectStep(stepId)}
              className={
                active
                  ? 'flex shrink-0 items-center gap-1.5 rounded-lg bg-primary px-2.5 py-1 text-[11px] font-semibold text-on-primary shadow-sm'
                  : 'flex shrink-0 items-center gap-1.5 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:text-on-surface'
              }
            >
              <span className="font-mono text-[10px] opacity-80">{index + 1}.</span>
              <span>{t.steps[stepId]}</span>
            </button>
          )
        })}
      </div>

      {/* Step Body */}
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
        {activeStep === 'context' && (
          <>
            <div className="rounded-xl border border-primary/25 bg-surface-container-lowest p-3.5">
              <span className="font-mono text-[10px] font-semibold text-primary uppercase">
                {t.contextLabel}
              </span>
              <p className="mt-1.5 text-xs leading-relaxed text-on-surface">
                {session.contextPt}
              </p>
              <p className="mt-2 text-[11px] text-outline">{t.contextInstruction}</p>
            </div>

            <div className="flex flex-col gap-2">
              <span className="font-mono text-[10px] font-semibold text-outline uppercase">
                {t.keyExpressionsLabel}
              </span>
              {session.keyExpressions.map((expr) => {
                const isSaved = Boolean(savedItems[expr.expression])
                const matchedTurnIndex = findExpressionTurnIndex(
                  session.turns,
                  expr.expression
                )
                const matchedTurn =
                  matchedTurnIndex !== null ? session.turns[matchedTurnIndex] : null
                const snippetKey = `expr:${expr.expression}`
                const isExprPlaying = activeSnippetKey === snippetKey

                return (
                  <div
                    key={expr.expression}
                    className={`flex items-center justify-between gap-2 rounded-xl border p-3 transition-colors ${
                      isExprPlaying
                        ? 'border-secondary/70 bg-secondary-container/15'
                        : 'border-surface-container-high bg-surface-container-lowest'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-xs font-semibold text-primary">
                          {expr.expression}
                        </p>
                        {matchedTurnIndex !== null && matchedTurn && (
                          <span className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-[9px] font-medium text-on-surface-variant">
                            {t.turnBadgePrefix} #{matchedTurnIndex + 1} • {matchedTurn.speaker}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 text-[11px] text-on-surface-variant">
                        {expr.meaningPt}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          onSpeakSnippet(
                            snippetKey,
                            expr.expression,
                            matchedTurn?.voiceVariant ?? 'default',
                            matchedTurnIndex
                          )
                        }
                        className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                          isExprPlaying
                            ? 'bg-secondary text-on-secondary'
                            : 'bg-surface-container text-on-surface-variant hover:text-primary'
                        }`}
                      >
                        {isExprPlaying && isLoadingAudio ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : isExprPlaying ? (
                          <Square className="h-2.5 w-2.5 fill-current" />
                        ) : (
                          <Volume2 className="h-3 w-3" />
                        )}
                        <span>US</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSave(expr.expression, expr.meaningPt)}
                        className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium ${
                          isSaved
                            ? 'bg-secondary-container/25 text-secondary'
                            : 'bg-surface-container text-on-surface-variant hover:text-primary'
                        }`}
                      >
                        {isSaved ? (
                          <Check className="h-3 w-3" />
                        ) : (
                          <BookmarkPlus className="h-3 w-3" />
                        )}
                        <span>
                          {isSaved ? tPhrasebook.savedShort : tPhrasebook.saveShort}
                        </span>
                      </button>
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="mt-auto flex justify-end pt-2">
              <button
                type="button"
                onClick={() => onSelectStep('main_idea')}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
              >
                <span>{t.goToMainIdea}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        )}

        {activeStep === 'main_idea' && (
          <>
            <QuestionBlock
              badge={t.mainIdeaBadge}
              badgeClass="text-primary"
              question={session.mainIdeaQuestion}
              language={language}
              selectedIndex={mainIdeaSelection}
              onSelect={onSelectMainIdea}
            />

            <div className="mt-auto flex justify-end pt-2">
              <button
                type="button"
                onClick={() => onSelectStep('details')}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
              >
                <span>{t.goToDetails}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        )}

        {activeStep === 'details' && (
          <>
            {session.detailQuestions.map((question, idx) => (
              <QuestionBlock
                key={idx}
                badge={`${t.detailBadge} ${idx + 1}`}
                badgeClass="text-tertiary"
                question={question}
                language={language}
                selectedIndex={detailSelections[idx] ?? null}
                onSelect={(optIdx) => onSelectDetail(idx, optIdx)}
              />
            ))}

            <div className="mt-auto flex justify-end pt-2">
              <button
                type="button"
                onClick={() => onSelectStep('chunks')}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
              >
                <span>{t.goToChunks}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        )}

        {activeStep === 'chunks' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] text-on-surface-variant">{t.chunksHint}</p>
              {chunkPrefetchProgress && chunkPrefetchProgress.total > 0 && (
                <span
                  className={`flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 font-mono text-[10px] font-medium ${
                    chunkPrefetchProgress.ready >= chunkPrefetchProgress.total
                      ? 'bg-secondary/15 text-secondary'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {chunkPrefetchProgress.ready >= chunkPrefetchProgress.total ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  )}
                  <span>
                    {chunkPrefetchProgress.ready >= chunkPrefetchProgress.total
                      ? `${t.chunksPrefetchReady} (${chunkPrefetchProgress.total}/${chunkPrefetchProgress.total})`
                      : `${t.chunksPrefetching}: ${chunkPrefetchProgress.ready}/${chunkPrefetchProgress.total}`}
                  </span>
                </span>
              )}
            </div>

            {selectedChunk && (
              <div className="flex items-start justify-between gap-2 rounded-xl border border-secondary/35 bg-secondary-container/15 p-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-secondary">
                    “{selectedChunk.chunk.chunk}”
                  </p>
                  <p className="mt-0.5 text-xs text-on-surface">
                    {selectedChunk.chunk.meaningPt}
                  </p>
                  {selectedChunk.chunk.reductionNote && (
                    <p className="mt-1 text-[11px] text-on-surface-variant">
                      {selectedChunk.chunk.reductionNote}
                    </p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onSpeakSnippet(
                        selectedChunk.snippetKey,
                        selectedChunk.chunk.chunk,
                        selectedChunk.voiceVariant,
                        selectedChunk.turnIndex
                      )
                    }
                    className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                      activeSnippetKey === selectedChunk.snippetKey
                        ? 'bg-secondary text-on-secondary'
                        : 'bg-surface-container text-primary hover:bg-surface-container-high'
                    }`}
                  >
                    {activeSnippetKey === selectedChunk.snippetKey && isLoadingAudio ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : activeSnippetKey === selectedChunk.snippetKey ? (
                      <Square className="h-2.5 w-2.5 fill-current" />
                    ) : (
                      <Volume2 className="h-3 w-3" />
                    )}
                    <span>US</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void handleSave(
                        selectedChunk.chunk.chunk,
                        selectedChunk.chunk.meaningPt
                      )
                    }
                    className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium ${
                      savedItems[selectedChunk.chunk.chunk]
                        ? 'bg-secondary-container/30 text-secondary'
                        : 'bg-surface-container text-on-surface-variant hover:text-primary'
                    }`}
                  >
                    {savedItems[selectedChunk.chunk.chunk] ? (
                      <Check className="h-3 w-3" />
                    ) : (
                      <BookmarkPlus className="h-3 w-3" />
                    )}
                    <span>
                      {savedItems[selectedChunk.chunk.chunk]
                        ? tPhrasebook.savedShort
                        : tPhrasebook.saveShort}
                    </span>
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              {session.turns.map((turn, tIdx) => (
                <div
                  key={tIdx}
                  className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-2.5"
                >
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      turn.voiceVariant === 'alt' ? 'text-secondary' : 'text-primary'
                    }`}
                  >
                    #{tIdx + 1} {turn.speaker}
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {turn.chunks.map((chunk, cIdx) => {
                      const snippetKey = `chunk:${tIdx}:${cIdx}`
                      const isSelected = selectedChunk?.snippetKey === snippetKey
                      const isChunkPlaying = activeSnippetKey === snippetKey
                      return (
                        <button
                          key={`${tIdx}-${cIdx}`}
                          type="button"
                          onClick={() => {
                            setSelectedChunk({
                              chunk,
                              voiceVariant: turn.voiceVariant,
                              turnIndex: tIdx,
                              snippetKey
                            })
                            onSpeakSnippet(
                              snippetKey,
                              chunk.chunk,
                              turn.voiceVariant,
                              tIdx
                            )
                          }}
                          className={`group flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs transition-all ${
                            isChunkPlaying
                              ? 'border-secondary bg-secondary text-on-secondary font-semibold'
                              : isSelected
                                ? 'border-secondary bg-secondary/15 font-semibold text-secondary'
                                : 'border-surface-container-high bg-surface-container text-on-surface hover:border-primary/50 hover:text-primary'
                          }`}
                        >
                          {isChunkPlaying && isLoadingAudio ? (
                            <Loader2 className="h-2.5 w-2.5 animate-spin" />
                          ) : isChunkPlaying ? (
                            <Square className="h-2.5 w-2.5 fill-current" />
                          ) : (
                            <Volume2 className="h-2.5 w-2.5 opacity-60 group-hover:opacity-100" />
                          )}
                          <span>{chunk.chunk}</span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-auto flex justify-end pt-2">
              <button
                type="button"
                onClick={() => onSelectStep('transcript')}
                className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
              >
                <span>{t.goToTranscript}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </>
        )}

        {activeStep === 'transcript' && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-secondary/30 bg-surface-container-lowest p-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-secondary/15 font-mono text-sm font-bold text-secondary">
                  {scoreSummary.score}%
                </div>
                <div>
                  <p className="text-xs font-semibold text-on-surface">
                    {t.comprehensionSummary}
                  </p>
                  <p className="text-[11px] text-outline">
                    {scoreSummary.correct}/{scoreSummary.total} {t.questionsCorrect}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {!isCompleted ? (
                  <button
                    type="button"
                    onClick={() => onCompleteSession(scoreSummary.score)}
                    className="flex items-center gap-1.5 rounded-lg bg-secondary-container px-3 py-1.5 text-xs font-semibold text-on-secondary-container hover:brightness-110"
                  >
                    <Award className="h-3.5 w-3.5" />
                    <span>{t.completeSessionBtn}</span>
                  </button>
                ) : (
                  <span className="flex items-center gap-1 rounded-lg bg-secondary/15 px-2.5 py-1 text-[11px] font-semibold text-secondary">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{t.sessionSaved}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {session.turns.map((turn, idx) => {
                const isTurnPlaying = playingTurnIndex === idx
                return (
                <div
                  key={idx}
                  className={`rounded-xl border p-3 transition-colors ${
                    isTurnPlaying
                      ? 'border-primary/70 bg-surface-container'
                      : 'border-surface-container-high bg-surface-container-lowest'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[10px] font-semibold ${
                        turn.voiceVariant === 'alt' ? 'text-secondary' : 'text-primary'
                      }`}
                    >
                      #{idx + 1} {turn.speaker}
                    </span>
                    <button
                      type="button"
                      onClick={() => onPlayTurn(idx)}
                      className={`flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] transition-colors ${
                        isTurnPlaying
                          ? 'bg-primary text-on-primary'
                          : 'bg-surface-container text-primary hover:bg-surface-container-high'
                      }`}
                    >
                      {isTurnPlaying && isLoadingAudio ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : isTurnPlaying ? (
                        <Square className="h-2.5 w-2.5 fill-current" />
                      ) : (
                        <Volume2 className="h-3 w-3" />
                      )}
                      <span>US</span>
                    </button>
                  </div>
                  <p className="mt-1 text-xs font-medium text-on-surface">{turn.text}</p>
                  <p className="mt-0.5 text-[11px] text-on-surface-variant">
                    {turn.translationPt}
                  </p>
                  {turn.connectedSpeechNotePt && (
                    <p className="mt-1.5 rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] text-primary">
                      {turn.connectedSpeechNotePt}
                    </p>
                  )}
                </div>
                )
              })}
            </div>

            <div className="mt-auto flex justify-end pt-2">
              <button
                type="button"
                onClick={onChooseAnother}
                className="rounded-xl bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-high"
              >
                {t.chooseAnother}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  )
}
