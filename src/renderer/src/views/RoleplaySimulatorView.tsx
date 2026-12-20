import {
  ArrowLeft,
  Headphones,
  Loader2,
  MessagesSquare,
  Volume2,
  VolumeX
} from 'lucide-react'
import { useCallback, useRef, useState } from 'react'
import type {
  AppLanguage,
  RoleplayActiveListeningMetrics,
  RoleplayChatItem,
  RoleplayListeningCheck,
  SummarizeRoleplayResponse
} from '../../../shared/ipc-contracts'
import { MicInputWarningBanner } from '../components/audio/MicInputWarningBanner'
import { RoleplayReportView } from '../components/roleplay/RoleplayReportView'
import { RoleplaySetupPanel } from '../components/roleplay/RoleplaySetupPanel'
import { RoleplayStep } from '../components/tracks/RoleplayStep'
import type { RoleplayScenarioPreset } from '../data/roleplay-scenarios'
import { useAudioRecorder } from '../hooks/useAudioRecorder'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { getTranslations } from '../i18n/translations'
import type { SupportedPlaybackRate } from '../utils/audio-playback-sequence'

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
  openingListeningCheck?: RoleplayListeningCheck
  objectives: string[]
  starterChips: string[]
}

type SimulatorPhase = 'setup' | 'active' | 'summary'

export function RoleplaySimulatorView({
  language,
  onSessionRecorded
}: RoleplaySimulatorViewProps) {
  const t = getTranslations(language).roleplay
  const isPt = language === 'pt-BR'

  const [phase, setPhase] = useState<SimulatorPhase>('setup')
  const [activeScenario, setActiveScenario] = useState<ActiveScenario | null>(null)
  const [history, setHistory] = useState<RoleplayChatItem[]>([])
  const [achievedObjectives, setAchievedObjectives] = useState<string[]>([])
  const [isSubmittingTurn, setIsSubmittingTurn] = useState(false)
  const [isSummarizing, setIsSummarizing] = useState(false)
  const [autoSpeakReply, setAutoSpeakReply] = useState(true)
  const [activeListeningMode, setActiveListeningMode] = useState(true)
  const [playbackRate, setPlaybackRate] = useState<SupportedPlaybackRate>(1.0)
  const [revealedAssistantIndices, setRevealedAssistantIndices] = useState<number[]>([])
  const [revealedBeforeReplyingIndices, setRevealedBeforeReplyingIndices] = useState<
    number[]
  >([])
  const [listeningChecksByTurn, setListeningChecksByTurn] = useState<
    Record<number, RoleplayListeningCheck>
  >({})
  const [selectedCheckpointAnswers, setSelectedCheckpointAnswers] = useState<
    Record<number, number>
  >({})
  const [summaryReport, setSummaryReport] =
    useState<SummarizeRoleplayResponse | null>(null)
  const [lastListeningMetrics, setLastListeningMetrics] =
    useState<RoleplayActiveListeningMetrics | null>(null)
  const [activeSpeakingLine, setActiveSpeakingLine] = useState<string | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [savedExpressions, setSavedExpressions] = useState<Record<string, boolean>>({})

  // Custom scenario form
  const [customPersona, setCustomPersona] = useState('')
  const [customScenario, setCustomScenario] = useState('')
  const [customObjectivesText, setCustomObjectivesText] = useState('')

  const sessionStartRef = useRef<number>(Date.now())
  const recorder = useAudioRecorder(language)
  const tts = useSpeechSynthesis('US', language)

  const speakAssistantLine = useCallback(
    (line: string, rate: SupportedPlaybackRate = playbackRate) => {
      setActiveSpeakingLine(line)
      tts.speak(line, 'US', rate, {
        onEnded: () => setActiveSpeakingLine(null),
        onError: () => setActiveSpeakingLine(null)
      })
    },
    [playbackRate, tts]
  )

  const stopAssistantSpeech = useCallback(() => {
    tts.stopSpeaking()
    setActiveSpeakingLine(null)
  }, [tts])

  const handleToggleActiveListening = useCallback(() => {
    setActiveListeningMode((prev) => {
      const next = !prev
      if (next) {
        setAutoSpeakReply(true)
      }
      return next
    })
  }, [])

  const startScenario = useCallback(
    (scenario: ActiveScenario) => {
      stopAssistantSpeech()
      recorder.clearRecording()
      setActiveScenario(scenario)
      setHistory([{ role: 'assistant', content: scenario.openingLine }])
      setAchievedObjectives([])
      setRevealedAssistantIndices([])
      setRevealedBeforeReplyingIndices([])
      setListeningChecksByTurn(
        scenario.openingListeningCheck ? { 0: scenario.openingListeningCheck } : {}
      )
      setSelectedCheckpointAnswers({})
      setSummaryReport(null)
      setLastListeningMetrics(null)
      setSavedExpressions({})
      setErrorMessage(null)
      sessionStartRef.current = Date.now()
      setPhase('active')
      if (autoSpeakReply || activeListeningMode) {
        speakAssistantLine(scenario.openingLine, playbackRate)
      }
    },
    [
      activeListeningMode,
      autoSpeakReply,
      playbackRate,
      recorder,
      speakAssistantLine,
      stopAssistantSpeech
    ]
  )

  const handleStartPreset = (preset: RoleplayScenarioPreset): void => {
    startScenario({
      title: isPt ? preset.titlePt : preset.titleEn,
      tag: preset.tag,
      persona: preset.persona,
      scenario: preset.scenario,
      openingLine: preset.openingLine,
      openingListeningCheck: isPt
        ? preset.openingListeningCheckPt
        : preset.openingListeningCheckEn,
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

  const handleRevealAssistantTurn = useCallback((turnIndex: number) => {
    setRevealedAssistantIndices((prev) =>
      prev.includes(turnIndex) ? prev : [...prev, turnIndex]
    )
    setRevealedBeforeReplyingIndices((prev) =>
      prev.includes(turnIndex) ? prev : [...prev, turnIndex]
    )
  }, [])

  const handleAnswerCheckpoint = useCallback(
    (turnIndex: number, optionIndex: number) => {
      setSelectedCheckpointAnswers((prev) => {
        if (prev[turnIndex] !== undefined) return prev
        return { ...prev, [turnIndex]: optionIndex }
      })
    },
    []
  )

  const submitTurn = useCallback(
    async (options: { text?: string; useAudio?: boolean }) => {
      if (!activeScenario || isSubmittingTurn) return
      if (options.useAudio && (!recorder.audioBytes || !recorder.mimeType)) return
      if (!options.useAudio && !options.text?.trim()) return

      setIsSubmittingTurn(true)
      setErrorMessage(null)
      stopAssistantSpeech()

      const previousAssistantIndices = history
        .map((msg, idx) => (msg.role === 'assistant' ? idx : -1))
        .filter((idx) => idx >= 0)
      const nextAssistantIndex = history.length + 1

      try {
        const res = await window.englishChecks.evaluateRoleplayTurn({
          persona: activeScenario.persona,
          scenario: activeScenario.scenario,
          objectives: activeScenario.objectives,
          history: history.map((m) => ({ role: m.role, content: m.content })),
          userMessage: options.useAudio ? undefined : options.text?.trim(),
          audio: options.useAudio ? (recorder.audioBytes ?? undefined) : undefined,
          mimeType: options.useAudio ? (recorder.mimeType ?? undefined) : undefined,
          activeListeningMode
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
          // Auto-reveal previous assistant turns now that the learner has replied
          setRevealedAssistantIndices((prev) =>
            Array.from(new Set([...prev, ...previousAssistantIndices]))
          )
          if (turn.listeningCheck) {
            const check = turn.listeningCheck
            setListeningChecksByTurn((prev) => ({
              ...prev,
              [nextAssistantIndex]: check
            }))
          }
          setAchievedObjectives((prev) =>
            Array.from(new Set([...prev, ...turn.achievedObjectives]))
          )
          if (options.useAudio) {
            recorder.clearRecording()
          }
          if ((autoSpeakReply || activeListeningMode) && turn.assistantReply.trim()) {
            speakAssistantLine(turn.assistantReply, playbackRate)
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
    [
      activeListeningMode,
      activeScenario,
      autoSpeakReply,
      history,
      isSubmittingTurn,
      playbackRate,
      recorder,
      speakAssistantLine,
      stopAssistantSpeech,
      t.turnError
    ]
  )

  const handleFinishSession = useCallback(async () => {
    if (!activeScenario || isSummarizing) return
    const userTurns = history.filter((m) => m.role === 'user')
    if (userTurns.length === 0) {
      setErrorMessage(t.needOneTurn)
      return
    }

    stopAssistantSpeech()
    if (recorder.isRecording) {
      recorder.stopRecording()
    }
    setIsSummarizing(true)
    setErrorMessage(null)

    const elapsedSeconds = Math.max(
      15,
      Math.round((Date.now() - sessionStartRef.current) / 1000)
    )

    let lastUserIndex = -1
    for (let i = history.length - 1; i >= 0; i--) {
      if (history[i].role === 'user') {
        lastUserIndex = i
        break
      }
    }

    const repliedAssistantIndices = history
      .map((msg, idx) => (msg.role === 'assistant' && idx < lastUserIndex ? idx : -1))
      .filter((idx) => idx >= 0)

    const revealedRepliedCount = repliedAssistantIndices.filter((idx) =>
      revealedBeforeReplyingIndices.includes(idx)
    ).length

    const answeredIndices = Object.keys(selectedCheckpointAnswers).map(Number)
    const checkpointsCorrect = answeredIndices.filter((idx) => {
      const check = listeningChecksByTurn[idx]
      return check !== undefined && selectedCheckpointAnswers[idx] === check.correctIndex
    }).length

    const activeListeningMetrics: RoleplayActiveListeningMetrics = {
      enabled: activeListeningMode,
      totalAssistantTurns: repliedAssistantIndices.length,
      revealedBeforeReplyingCount: revealedRepliedCount,
      checkpointsTotal: answeredIndices.length,
      checkpointsCorrect
    }

    try {
      const res = await window.englishChecks.summarizeRoleplay({
        persona: activeScenario.persona,
        scenario: activeScenario.scenario,
        objectives: activeScenario.objectives,
        achievedObjectives,
        history: history.map((m) => ({ role: m.role, content: m.content })),
        durationSeconds: elapsedSeconds,
        activeListeningMetrics
      })

      if (res.ok) {
        setSummaryReport(res.data)
        setLastListeningMetrics(activeListeningMetrics)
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
    activeListeningMode,
    activeScenario,
    history,
    isSummarizing,
    listeningChecksByTurn,
    onSessionRecorded,
    recorder,
    revealedBeforeReplyingIndices,
    selectedCheckpointAnswers,
    stopAssistantSpeech,
    t.needOneTurn,
    t.summaryError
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
    stopAssistantSpeech()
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

        <div className="flex flex-wrap items-center gap-2">
          {phase === 'active' && (
            <button
              type="button"
              onClick={handleToggleActiveListening}
              className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors ${
                activeListeningMode
                  ? 'bg-primary/15 text-primary'
                  : 'bg-surface-container text-outline hover:text-on-surface'
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              <span>{t.activeListeningToggle}</span>
            </button>
          )}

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

      {tts.voiceWarning && phase === 'active' && (
        <div className="rounded-xl border border-tertiary/30 bg-tertiary-container/20 px-3 py-1.5 text-[11px] text-tertiary">
          {tts.voiceWarning}
        </div>
      )}

      {phase === 'setup' && (
        <RoleplaySetupPanel
          language={language}
          activeListeningMode={activeListeningMode}
          onToggleActiveListening={handleToggleActiveListening}
          customPersona={customPersona}
          customScenario={customScenario}
          customObjectivesText={customObjectivesText}
          onChangeCustomPersona={setCustomPersona}
          onChangeCustomScenario={setCustomScenario}
          onChangeCustomObjectives={setCustomObjectivesText}
          onStartPreset={handleStartPreset}
          onStartCustom={handleStartCustom}
        />
      )}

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
              hasRecording={Boolean(
                recorder.audioBytes && recorder.audioBytes.byteLength > 0
              )}
              isSubmitting={isSubmittingTurn || isSummarizing}
              onSpeakLine={(line) => speakAssistantLine(line, playbackRate)}
              onToggleRecording={() => {
                stopAssistantSpeech()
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
              activeListeningMode={activeListeningMode}
              playbackRate={playbackRate}
              onChangePlaybackRate={setPlaybackRate}
              revealedAssistantIndices={revealedAssistantIndices}
              onRevealAssistantTurn={handleRevealAssistantTurn}
              listeningChecksByTurn={listeningChecksByTurn}
              selectedCheckpointAnswers={selectedCheckpointAnswers}
              onAnswerCheckpoint={handleAnswerCheckpoint}
              isLoadingAudio={tts.isLoadingAudio}
              isSpeakingAudio={tts.isSpeaking}
              activeSpeakingLine={activeSpeakingLine}
              onStopSpeaking={stopAssistantSpeech}
            />
          </div>
        </div>
      )}

      {phase === 'summary' && summaryReport && activeScenario && (
        <RoleplayReportView
          language={language}
          report={summaryReport}
          activeListeningMetrics={lastListeningMetrics}
          savedExpressions={savedExpressions}
          onSpeakUs={(text) => tts.speak(text, 'US', 1.0)}
          onSaveExpression={(phrase, notePt) => void handleSaveExpression(phrase, notePt)}
          onRepeatScenario={() => startScenario(activeScenario)}
          onNewScenario={handleBackToSetup}
        />
      )}
    </div>
  )
}
