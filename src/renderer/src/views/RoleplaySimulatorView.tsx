import {
  ArrowLeft,
  Award,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Loader2,
  MessagesSquare,
  Play,
  RotateCcw,
  Sparkles,
  Volume2,
  VolumeX
} from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import type {
  AppLanguage,
  RoleplayChatItem,
  SummarizeRoleplayResponse
} from '../../../shared/ipc-contracts'
import { MicInputWarningBanner } from '../components/audio/MicInputWarningBanner'
import { RoleplayStep } from '../components/tracks/RoleplayStep'
import {
  ROLEPLAY_SCENARIO_PRESETS,
  type RoleplayScenarioPreset
} from '../data/roleplay-scenarios'
import { useAudioRecorder } from '../hooks/useAudioRecorder'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { getTranslations } from '../i18n/translations'

interface RoleplaySimulatorViewProps {
  language: AppLanguage
  onSessionRecorded?: () => void
}

interface ActiveScenario {
  title: string
  tag: string
  persona: string
  scenario: string
  openingLine: string
  objectives: string[]
  starterChips: string[]
}

type SimulatorPhase = 'setup' | 'active' | 'summary'

export function RoleplaySimulatorView({
  language,
  onSessionRecorded
}: RoleplaySimulatorViewProps) {
  const t = getTranslations(language).roleplay
  const tPhrasebook = getTranslations(language).phrasebook
  const isPt = language === 'pt-BR'

  const [phase, setPhase] = useState<SimulatorPhase>('setup')
  const [activeScenario, setActiveScenario] = useState<ActiveScenario | null>(null)
  const [history, setHistory] = useState<RoleplayChatItem[]>([])
  const [achievedObjectives, setAchievedObjectives] = useState<string[]>([])
  const [isSubmittingTurn, setIsSubmittingTurn] = useState(false)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [autoSpeakReply, setAutoSpeakReply] = useState(true)
  const [summaryReport, setSummaryReport] =
    useState<SummarizeRoleplayResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [savedExpressions, setSavedExpressions] = useState<Record<string, boolean>>({})

  // Custom scenario form
  const [customPersona, setCustomPersona] = useState('')
  const [customScenario, setCustomScenario] = useState('')
  const [customObjectivesText, setCustomObjectivesText] = useState('')

  const sessionStartRef = useRef<number>(Date.now())
  const recorder = useAudioRecorder(language)
  const tts = useSpeechSynthesis('US', language)

  const startScenario = useCallback(
    (scenario: ActiveScenario) => {
      tts.stopSpeaking()
      recorder.clearRecording()
      setActiveScenario(scenario)
      setHistory([{ role: 'assistant', content: scenario.openingLine }])
      setAchievedObjectives([])
      setSummaryReport(null)
      setSavedExpressions({})
      setErrorMessage(null)
      sessionStartRef.current = Date.now()
      setPhase('active')
      if (autoSpeakReply) {
        tts.speak(scenario.openingLine, 'US', 1.0)
      }
    },
    [autoSpeakReply, recorder, tts]
  )

  const handleStartPreset = (preset: RoleplayScenarioPreset): void => {
    startScenario({
      title: isPt ? preset.titlePt : preset.titleEn,
      tag: preset.tag,
      persona: preset.persona,
      scenario: preset.scenario,
      openingLine: preset.openingLine,
      objectives: preset.objectives,
      starterChips: preset.starterChips
    })
  }

  const handleStartCustom = (): void => {
    const persona = customPersona.trim()
    const scenario = customScenario.trim()
    if (!persona || !scenario) return

    const parsedObjectives = customObjectivesText
      .split(/\n|;/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 4)

    const objectives =
      parsedObjectives.length > 0
        ? parsedObjectives
        : ['Explain your main point clearly', 'Respond naturally to follow-up questions']

    startScenario({
      title: persona,
      tag: 'conversation',
      persona,
      scenario,
      openingLine: `Hi! Let's get started. ${scenario.endsWith('.') ? scenario : `${scenario}.`} How would you like to begin?`,
      objectives,
      starterChips: [
        'Thanks for taking the time—',
        'From my perspective,',
        'Could we align on'
      ]
    })
  }

  const submitTurn = useCallback(
    async (options: { text?: string; useAudio?: boolean }) => {
      if (!activeScenario || isSubmittingTurn) return
      if (options.useAudio && (!recorder.audioBytes || !recorder.mimeType)) return
      if (!options.useAudio && !options.text?.trim()) return

      setIsSubmittingTurn(true)
      setErrorMessage(null)
      tts.stopSpeaking()

      try {
        const res = await window.englishChecks.evaluateRoleplayTurn({
          persona: activeScenario.persona,
          scenario: activeScenario.scenario,
          objectives: activeScenario.objectives,
          history: history.map((m) => ({ role: m.role, content: m.content })),
          userMessage: options.useAudio ? undefined : options.text?.trim(),
          audio: options.useAudio ? (recorder.audioBytes ?? undefined) : undefined,
          mimeType: options.useAudio ? (recorder.mimeType ?? undefined) : undefined
        })

        if (res.ok) {
          const turn = res.data
          setHistory((prev) => [
            ...prev,
            {
              role: 'user',
              content: turn.userTranscript || options.text?.trim() || '...',
              feedback: turn.turnFeedback
            },
            {
              role: 'assistant',
              content: turn.assistantReply
            }
          ])
          setAchievedObjectives((prev) =>
            Array.from(new Set([...prev, ...turn.achievedObjectives]))
          )
          if (options.useAudio) {
            recorder.clearRecording()
          }
          if (autoSpeakReply && turn.assistantReply.trim()) {
            tts.speak(turn.assistantReply, 'US', 1.0)
          }
        } else {
          setErrorMessage(res.error)
        }
      } catch (err) {
        setErrorMessage(err instanceof Error ? err.message : t.turnError)
      } finally {
        setIsSubmittingTurn(false)
      }
    },
    [activeScenario, autoSpeakReply, history, isSubmittingTurn, recorder, t.turnError, tts]
  )

  const handleFinishSession = useCallback(async () => {
    if (!activeScenario || isSummarizing) return
    const userTurns = history.filter((m) => m.role === 'user')
    if (userTurns.length === 0) {
      setErrorMessage(t.needOneTurn)
      return
    }

    tts.stopSpeaking()
    if (recorder.isRecording) {
      recorder.stopRecording()
    }
    setIsSummarizing(true)
    setErrorMessage(null)

    const elapsedSeconds = Math.max(
      15,
      Math.round((Date.now() - sessionStartRef.current) / 1000)
    )

    try {
      const res = await window.englishChecks.summarizeRoleplay({
        persona: activeScenario.persona,
        scenario: activeScenario.scenario,
        objectives: activeScenario.objectives,
        achievedObjectives,
        history: history.map((m) => ({ role: m.role, content: m.content })),
        durationSeconds: elapsedSeconds
      })

      if (res.ok) {
        setSummaryReport(res.data)
        setPhase('summary')
        onSessionRecorded?.()
      } else {
        setErrorMessage(res.error)
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.summaryError)
    } finally {
      setIsSummarizing(false)
    }
  }, [
    achievedObjectives,
    activeScenario,
    history,
    isSummarizing,
    onSessionRecorded,
    recorder,
    t.needOneTurn,
    t.summaryError,
    tts
  ])

  const handleSaveExpression = async (phrase: string, notePt: string): Promise<void> => {
    const res = await window.englishChecks.savePhrasebookItem({
      phrase,
      meaningPt: notePt,
      tag: activeScenario?.tag ?? 'conversation',
      source: 'manual'
    })
    if (res.ok) {
      setSavedExpressions((prev) => ({ ...prev, [phrase]: true }))
    }
  }

  const handleBackToSetup = (): void => {
    tts.stopSpeaking()
    recorder.clearRecording()
    setPhase('setup')
    setErrorMessage(null)
  }

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-hidden p-3">
      {/* Top Bar */}
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-container-high bg-surface-container-low px-3.5 py-2 shadow-md">
        <div className="flex items-center gap-2">
          <MessagesSquare className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold text-on-surface">{t.title}</span>
          {activeScenario && phase !== 'setup' && (
            <span className="rounded-full bg-surface-container px-2 py-0.5 text-[10px] font-medium text-primary">
              {activeScenario.title}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoSpeakReply((prev) => !prev)}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
              autoSpeakReply
                ? 'bg-secondary/15 text-secondary'
                : 'bg-surface-container text-outline hover:text-on-surface'
            }`}
          >
            {autoSpeakReply ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            <span>{t.autoSpeakUs}</span>
          </button>

          {phase !== 'setup' && (
            <button
              type="button"
              onClick={handleBackToSetup}
              className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>{t.backToScenarios}</span>
            </button>
          )}
        </div>
      </section>

      {errorMessage && (
        <div className="rounded-xl border border-error/30 bg-error-container/25 px-3 py-2 text-[11px] text-error">
          {errorMessage}
        </div>
      )}

      {/* Phase 1: Scenario Picker & Custom Form */}
      {phase === 'setup' && (
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {ROLEPLAY_SCENARIO_PRESETS.map((preset) => (
              <article
                key={preset.id}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-sm transition-colors hover:border-primary/40"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface">
                      {isPt ? preset.titlePt : preset.titleEn}
                    </span>
                    <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                      {preset.level}
                    </span>
                  </div>
                  <span className="text-[10px] font-medium text-secondary">
                    {preset.persona}
                  </span>
                  <p className="text-[11px] leading-relaxed text-on-surface-variant">
                    {preset.scenario}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => handleStartPreset(preset)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container transition-all hover:brightness-110"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>{t.startScenario}</span>
                </button>
              </article>
            ))}
          </div>

          {/* Custom Scenario Builder */}
          <section className="flex flex-col gap-2.5 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-sm">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="text-xs font-semibold text-on-surface">{t.customTitle}</h2>
            </div>
            <div className="grid grid-cols-1 gap-2 lg:grid-cols-12">
              <input
                type="text"
                value={customPersona}
                onChange={(e) => setCustomPersona(e.target.value)}
                maxLength={120}
                placeholder={t.customPersonaPlaceholder}
                className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-4"
              />
              <input
                type="text"
                value={customScenario}
                onChange={(e) => setCustomScenario(e.target.value)}
                maxLength={400}
                placeholder={t.customScenarioPlaceholder}
                className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-4"
              />
              <input
                type="text"
                value={customObjectivesText}
                onChange={(e) => setCustomObjectivesText(e.target.value)}
                maxLength={300}
                placeholder={t.customObjectivesPlaceholder}
                className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-3"
              />
              <button
                type="button"
                disabled={!customPersona.trim() || !customScenario.trim()}
                onClick={handleStartCustom}
                className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 lg:col-span-1"
              >
                {t.startCustom}
              </button>
            </div>
          </section>
        </div>
      )}

      {/* Phase 2: Active Multi-Turn Conversation */}
      {phase === 'active' && activeScenario && (
        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
          {!recorder.isRecording && Boolean(recorder.audioBytes) && (
            <MicInputWarningBanner
              language={language}
              captureQuality={recorder.captureQuality}
              compact
            />
          )}

          {isSummarizing && (
            <div className="flex items-center gap-2 rounded-xl border border-primary/30 bg-primary/10 px-3 py-2 text-xs text-primary">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>{t.generatingReport}</span>
            </div>
          )}

          <div className="min-h-0 flex-1 overflow-y-auto">
            <RoleplayStep
              language={language}
              payload={{
                type: 'roleplay',
                persona: activeScenario.persona,
                scenario: activeScenario.scenario,
                openingLine: activeScenario.openingLine,
                objectives: activeScenario.objectives,
                starterChips: activeScenario.starterChips,
                maxTurns: 8
              }}
              history={history}
              achievedObjectives={achievedObjectives}
              isRecording={recorder.isRecording}
              isPlayingRecording={recorder.isPlayingRecording}
              hasRecording={Boolean(recorder.audioBytes && recorder.audioBytes.byteLength > 0)}
              isSubmitting={isSubmittingTurn || isSummarizing}
              onSpeakLine={(line) => tts.speak(line, 'US', 1.0)}
              onToggleRecording={() => {
                tts.stopSpeaking()
                void recorder.toggleRecording()
              }}
              onTogglePlayback={() => {
                if (recorder.isPlayingRecording) recorder.stopPlayback()
                else recorder.playRecording()
              }}
              onSendTextTurn={(msg) => void submitTurn({ text: msg })}
              onSendVoiceTurn={() => void submitTurn({ useAudio: true })}
              onFinishRoleplay={() => void handleFinishSession()}
              onRestartRoleplay={() => startScenario(activeScenario)}
            />
          </div>
        </div>
      )}

      {/* Phase 3: Final Coaching Report */}
      {phase === 'summary' && summaryReport && activeScenario && (
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
          <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-secondary/30 bg-surface-container-low p-4 shadow-md">
            <div className="flex items-center gap-3">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary/15 font-mono text-lg font-bold text-secondary">
                {Math.round(summaryReport.overallScore)}%
              </div>
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-1.5">
                  <Award className="h-4 w-4 text-secondary" />
                  <h2 className="text-sm font-semibold text-on-surface">
                    {t.reportTitle}
                  </h2>
                </div>
                <p className="max-w-2xl text-xs leading-relaxed text-on-surface-variant">
                  {summaryReport.summaryPt}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => startScenario(activeScenario)}
                className="flex items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-xs font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{t.repeatScenario}</span>
              </button>
              <button
                type="button"
                onClick={handleBackToSetup}
                className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-on-primary hover:brightness-110"
              >
                <span>{t.newScenario}</span>
              </button>
            </div>
          </section>

          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            {/* Natural Expressions -> Phrasebook */}
            <section className="flex flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5">
              <h3 className="text-xs font-semibold text-on-surface">
                {t.naturalExpressionsTitle}
              </h3>
              <div className="flex flex-col gap-2">
                {summaryReport.naturalExpressions.map((expr) => {
                  const isSaved = Boolean(savedExpressions[expr.phrase])
                  return (
                    <div
                      key={expr.phrase}
                      className="flex items-start justify-between gap-2 rounded-lg bg-surface-container-lowest p-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-primary">
                          “{expr.phrase}”
                        </p>
                        <p className="mt-0.5 text-[11px] text-on-surface-variant">
                          {expr.notePt}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => tts.speak(expr.phrase, 'US', 1.0)}
                          className="rounded-md bg-surface-container p-1.5 text-outline hover:text-primary"
                          title={t.listenUs}
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void handleSaveExpression(expr.phrase, expr.notePt)
                          }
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
            </section>

            {/* Grammar & Phonemes */}
            <section className="flex flex-col gap-3 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5">
              <div>
                <h3 className="text-xs font-semibold text-on-surface">
                  {t.grammarHighlightsTitle}
                </h3>
                {summaryReport.grammarHighlights.length === 0 ? (
                  <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-secondary">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{t.noGrammarIssues}</span>
                  </p>
                ) : (
                  <div className="mt-2 flex flex-col gap-2">
                    {summaryReport.grammarHighlights.map((item, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-surface-container-lowest p-2.5 text-[11px]"
                      >
                        <p className="text-error line-through">{item.original}</p>
                        <p className="mt-0.5 font-semibold text-secondary">
                          → {item.improved}
                        </p>
                        <p className="mt-1 text-on-surface-variant">{item.tipPt}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {summaryReport.flaggedPhonemes.length > 0 && (
                <div className="border-t border-surface-container-high/50 pt-2.5">
                  <h3 className="text-xs font-semibold text-on-surface">
                    {t.flaggedPhonemesTitle}
                  </h3>
                  <p className="mt-0.5 text-[10px] text-outline">
                    {t.flaggedPhonemesHint}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {summaryReport.flaggedPhonemes.map((ph, idx) => (
                      <button
                        key={`${ph.word}-${idx}`}
                        type="button"
                        onClick={() => tts.speak(ph.word, 'US', 1.0)}
                        title={ph.userIssue}
                        className="flex items-center gap-1 rounded-md bg-tertiary-container/20 px-2 py-1 text-[11px] text-tertiary hover:bg-tertiary-container/30"
                      >
                        <Volume2 className="h-3 w-3" />
                        <span className="font-semibold text-on-surface">{ph.word}</span>
                        <span className="font-mono text-[10px]">{ph.expectedSound}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  )
}
