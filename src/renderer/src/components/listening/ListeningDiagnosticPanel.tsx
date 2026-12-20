import { ArrowLeft } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  computeDiagnosticSummary,
  scoreComprehensionProbe,
  scoreRecognitionProbe,
  scoreSegmentationProbe,
  scoreSpeedProbe,
  type AppLanguage,
  type DiagnosticBottleneck,
  type ListeningDiagnosticLevel,
  type ListeningDiagnosticRecord,
  type ListeningDiagnosticSet
} from '../../../../shared/ipc-contracts'
import { LISTENING_DIAGNOSTIC_SETS } from '../../data/listening-diagnostic-seed'
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis'
import { getTranslations } from '../../i18n/translations'
import { ComprehensionStep, SpeedStep } from './diagnostic/ComprehensionAndSpeedSteps'
import { deterministicShuffle } from './diagnostic/DiagnosticAudioPlayer'
import { DiagnosticLandingView } from './diagnostic/DiagnosticLandingView'
import { DiagnosticReportView } from './diagnostic/DiagnosticReportView'
import {
  RecognitionStep,
  SegmentationStep
} from './diagnostic/RecognitionAndSegmentationSteps'

type DiagnosticStep = 'recognition' | 'segmentation' | 'comprehension' | 'speed' | 'report'

const STEP_KEYS: readonly DiagnosticStep[] = [
  'recognition',
  'segmentation',
  'comprehension',
  'speed',
  'report'
]

interface ListeningDiagnosticPanelProps {
  language: AppLanguage
  onOpenGuidedListening: () => void
  onOpenPronunciationLab?: () => void
  onSessionRecorded?: () => void
}

export function ListeningDiagnosticPanel({
  language,
  onOpenGuidedListening,
  onOpenPronunciationLab,
  onSessionRecorded
}: ListeningDiagnosticPanelProps) {
  const t = getTranslations(language).listening.diagnostic
  const tts = useSpeechSynthesis('US', language)
  const { speak, stopSpeaking } = tts

  const [batteries, setBatteries] = useState<ListeningDiagnosticSet[]>(() => [
    ...LISTENING_DIAGNOSTIC_SETS
  ])
  const [isGenerating, setIsGenerating] = useState(false)
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [history, setHistory] = useState<ListeningDiagnosticRecord[]>([])
  const [activeSet, setActiveSet] = useState<ListeningDiagnosticSet | null>(null)
  const [step, setStep] = useState<DiagnosticStep>('recognition')
  const [replaysCount, setReplaysCount] = useState(0)

  const [selectedWords, setSelectedWords] = useState<string[]>([])
  const [recognitionChecked, setRecognitionChecked] = useState(false)
  const [selectedChunks, setSelectedChunks] = useState<string[]>([])
  const [segmentationChecked, setSegmentationChecked] = useState(false)
  const [compAnswers, setCompAnswers] = useState<Record<number, number>>({})
  const [compChecked, setCompChecked] = useState(false)
  const [speedNormalSelection, setSpeedNormalSelection] = useState<number | null>(null)
  const [speedNormalChecked, setSpeedNormalChecked] = useState(false)
  const [speedSlowSelection, setSpeedSlowSelection] = useState<number | null>(null)
  const [speedSlowChecked, setSpeedSlowChecked] = useState(false)

  const [savedRecord, setSavedRecord] = useState<ListeningDiagnosticRecord | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const startedAtRef = useRef<number>(Date.now())
  const hasPersistedRef = useRef<boolean>(false)

  useEffect(() => {
    void window.englishChecks
      .getListeningDiagnostics()
      .then((res) => {
        if (res.ok) setHistory(res.data)
      })
      .catch(() => {})
    return () => stopSpeaking()
  }, [stopSpeaking])

  // Prefetch all 4 probe audio clips sequentially as soon as a battery opens
  // so steps 2-4 play instantaneously from userData/tts-cache without waiting.
  useEffect(() => {
    if (!activeSet) return
    let cancelled = false
    const texts = [
      activeSet.recognition.audioText,
      activeSet.segmentation.audioText,
      activeSet.comprehension.audioText,
      activeSet.speed.audioText
    ]

    void (async () => {
      for (const text of texts) {
        if (cancelled) break
        try {
          await window.englishChecks.getOfflineAudio({
            text,
            accent: 'US',
            voiceVariant: 'default'
          })
        } catch {
          // Best-effort warmup; clicking Play still retries or falls back to SAPI.
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [activeSet])

  const startBattery = useCallback(
    (battery: ListeningDiagnosticSet) => {
      stopSpeaking()
      setActiveSet(battery)
      setStep('recognition')
      setReplaysCount(0)
      setSelectedWords([])
      setRecognitionChecked(false)
      setSelectedChunks([])
      setSegmentationChecked(false)
      setCompAnswers({})
      setCompChecked(false)
      setSpeedNormalSelection(null)
      setSpeedNormalChecked(false)
      setSpeedSlowSelection(null)
      setSpeedSlowChecked(false)
      setSavedRecord(null)
      setSaveError(null)
      startedAtRef.current = Date.now()
      hasPersistedRef.current = false
    },
    [stopSpeaking]
  )

  const exitBattery = useCallback(() => {
    stopSpeaking()
    setActiveSet(null)
  }, [stopSpeaking])

  const playProbeAudio = useCallback(
    (text: string, rate: number) => {
      if (tts.isSpeaking || tts.isLoadingAudio) {
        stopSpeaking()
        return
      }
      setReplaysCount((prev) => prev + 1)
      speak(text, 'US', rate, { voiceVariant: 'default' })
    },
    [speak, stopSpeaking, tts.isLoadingAudio, tts.isSpeaking]
  )

  const goToStep = useCallback(
    (next: DiagnosticStep) => {
      stopSpeaking()
      setReplaysCount(0)
      setStep(next)
    },
    [stopSpeaking]
  )

  const recognitionChips = useMemo(
    () =>
      activeSet
        ? deterministicShuffle(
            [...activeSet.recognition.targetWords, ...activeSet.recognition.distractorWords],
            `${activeSet.id}-recognition`
          )
        : [],
    [activeSet]
  )

  const segmentationChips = useMemo(
    () =>
      activeSet
        ? deterministicShuffle(
            [...activeSet.segmentation.orderedChunks, activeSet.segmentation.distractorChunk],
            `${activeSet.id}-segmentation`
          )
        : [],
    [activeSet]
  )

  const recognitionResult = useMemo(
    () =>
      activeSet
        ? scoreRecognitionProbe(activeSet.recognition.targetWords, selectedWords)
        : null,
    [activeSet, selectedWords]
  )

  const segmentationResult = useMemo(
    () =>
      activeSet
        ? scoreSegmentationProbe(activeSet.segmentation.orderedChunks, selectedChunks)
        : null,
    [activeSet, selectedChunks]
  )

  const comprehensionResult = useMemo(
    () =>
      activeSet
        ? scoreComprehensionProbe(activeSet.comprehension.questions, compAnswers)
        : null,
    [activeSet, compAnswers]
  )

  const speedResult = useMemo(
    () =>
      activeSet
        ? scoreSpeedProbe(
            speedNormalSelection === activeSet.speed.correctIndex,
            speedSlowSelection === activeSet.speed.correctIndex
          )
        : null,
    [activeSet, speedNormalSelection, speedSlowSelection]
  )

  const finalSummary = useMemo(
    () =>
      recognitionResult && segmentationResult && comprehensionResult && speedResult
        ? computeDiagnosticSummary({
            recognitionScore: recognitionResult.score,
            segmentationScore: segmentationResult.score,
            comprehensionScore: comprehensionResult.score,
            speedScore: speedResult.score,
            speedOutcome: speedResult.outcome
          })
        : null,
    [comprehensionResult, recognitionResult, segmentationResult, speedResult]
  )

  useEffect(() => {
    if (
      step !== 'report' ||
      !activeSet ||
      !recognitionResult ||
      !segmentationResult ||
      !comprehensionResult ||
      !speedResult ||
      !finalSummary ||
      hasPersistedRef.current
    ) {
      return
    }
    hasPersistedRef.current = true
    const durationSeconds = Math.max(
      30,
      Math.round((Date.now() - startedAtRef.current) / 1000)
    )

    void window.englishChecks
      .saveListeningDiagnostic({
        setId: activeSet.id,
        level: activeSet.level,
        recognitionScore: recognitionResult.score,
        segmentationScore: segmentationResult.score,
        comprehensionScore: comprehensionResult.score,
        speedScore: speedResult.score,
        overallScore: finalSummary.overallScore,
        primaryBottleneck: finalSummary.primaryBottleneck,
        speedOutcome: speedResult.outcome,
        durationSeconds
      })
      .then((res) => {
        if (res.ok) {
          setSavedRecord(res.data)
          setHistory((prev) => [res.data, ...prev.filter((r) => r.id !== res.data.id)])
          onSessionRecorded?.()
        } else {
          setSaveError(res.error)
        }
      })
      .catch((err) => {
        setSaveError(err instanceof Error ? err.message : 'Failed to save diagnostic')
      })
  }, [
    activeSet,
    comprehensionResult,
    finalSummary,
    onSessionRecorded,
    recognitionResult,
    segmentationResult,
    speedResult,
    step
  ])

  const handleBottleneckAction = (bottleneck: DiagnosticBottleneck): void => {
    if (bottleneck === 'recognition' && onOpenPronunciationLab) {
      onOpenPronunciationLab()
      return
    }
    onOpenGuidedListening()
  }

  const handleGenerateBattery = useCallback(
    async (topic: string, level: ListeningDiagnosticLevel): Promise<void> => {
      if (isGenerating) return
      setIsGenerating(true)
      setGenerateError(null)
      try {
        const res = await window.englishChecks.generateListeningDiagnostic({
          topic: topic || undefined,
          level
        })
        if (res.ok) {
          setBatteries((prev) => [res.data, ...prev])
          startBattery(res.data)
        } else {
          setGenerateError(res.error)
        }
      } catch (err) {
        setGenerateError(
          err instanceof Error ? err.message : t.aiGenerateError
        )
      } finally {
        setIsGenerating(false)
      }
    },
    [isGenerating, startBattery, t.aiGenerateError]
  )

  if (!activeSet) {
    return (
      <DiagnosticLandingView
        language={language}
        batteries={batteries}
        history={history}
        isGenerating={isGenerating}
        generateError={generateError}
        onStartBattery={startBattery}
        onGenerateBattery={handleGenerateBattery}
      />
    )
  }

  const currentStepIndex = STEP_KEYS.indexOf(step)
  const previousRun =
    savedRecord !== null
      ? history.find((item) => item.id !== savedRecord.id) ?? null
      : history[0] ?? null

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-container-high bg-surface-container-low px-3.5 py-2.5 shadow-sm">
        <div className="flex flex-wrap items-center gap-1.5">
          {STEP_KEYS.map((s, idx) => (
            <span
              key={s}
              className={`rounded-lg px-2 py-1 font-mono text-[10px] font-semibold ${
                s === step
                  ? 'bg-primary text-on-primary'
                  : idx < currentStepIndex
                    ? 'bg-secondary/15 text-secondary'
                    : 'bg-surface-container text-outline'
              }`}
            >
              {t.stepLabels[s]}
            </span>
          ))}
        </div>

        <button
          type="button"
          onClick={exitBattery}
          className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.backToBatteries}</span>
        </button>
      </section>

      {step === 'recognition' && recognitionResult && (
        <RecognitionStep
          language={language}
          probe={activeSet.recognition}
          chips={recognitionChips}
          selectedWords={selectedWords}
          checked={recognitionChecked}
          result={recognitionResult}
          isLoadingAudio={tts.isLoadingAudio}
          isSpeaking={tts.isSpeaking}
          replaysCount={replaysCount}
          onPlayAudio={() => playProbeAudio(activeSet.recognition.audioText, 1.0)}
          onToggleWord={(word) =>
            setSelectedWords((prev) =>
              prev.includes(word) ? prev.filter((item) => item !== word) : [...prev, word]
            )
          }
          onCheck={() => setRecognitionChecked(true)}
          onNext={() => goToStep('segmentation')}
        />
      )}

      {step === 'segmentation' && segmentationResult && (
        <SegmentationStep
          language={language}
          probe={activeSet.segmentation}
          chips={segmentationChips}
          selectedChunks={selectedChunks}
          checked={segmentationChecked}
          result={segmentationResult}
          isLoadingAudio={tts.isLoadingAudio}
          isSpeaking={tts.isSpeaking}
          replaysCount={replaysCount}
          onPlayAudio={() => playProbeAudio(activeSet.segmentation.audioText, 1.0)}
          onAppendChunk={(chunk) => setSelectedChunks((prev) => [...prev, chunk])}
          onRemoveAt={(idx) =>
            setSelectedChunks((prev) => prev.filter((_, i) => i !== idx))
          }
          onClear={() => setSelectedChunks([])}
          onCheck={() => setSegmentationChecked(true)}
          onNext={() => goToStep('comprehension')}
        />
      )}

      {step === 'comprehension' && (
        <ComprehensionStep
          language={language}
          probe={activeSet.comprehension}
          answers={compAnswers}
          checked={compChecked}
          isLoadingAudio={tts.isLoadingAudio}
          isSpeaking={tts.isSpeaking}
          replaysCount={replaysCount}
          onPlayAudio={() => playProbeAudio(activeSet.comprehension.audioText, 1.0)}
          onSelectAnswer={(qIdx, optIdx) =>
            setCompAnswers((prev) => ({ ...prev, [qIdx]: optIdx }))
          }
          onCheck={() => setCompChecked(true)}
          onNext={() => goToStep('speed')}
        />
      )}

      {step === 'speed' && speedResult && (
        <SpeedStep
          language={language}
          probe={activeSet.speed}
          normalSelection={speedNormalSelection}
          normalChecked={speedNormalChecked}
          slowSelection={speedSlowSelection}
          slowChecked={speedSlowChecked}
          result={speedResult}
          isLoadingAudio={tts.isLoadingAudio}
          isSpeaking={tts.isSpeaking}
          replaysCount={replaysCount}
          onPlayAudio={(rate) => playProbeAudio(activeSet.speed.audioText, rate)}
          onSelectNormal={setSpeedNormalSelection}
          onSelectSlow={setSpeedSlowSelection}
          onCheckNormal={() => setSpeedNormalChecked(true)}
          onCheckSlow={() => setSpeedSlowChecked(true)}
          onFinish={() => goToStep('report')}
        />
      )}

      {step === 'report' &&
        recognitionResult &&
        segmentationResult &&
        comprehensionResult &&
        speedResult &&
        finalSummary && (
          <DiagnosticReportView
            language={language}
            battery={activeSet}
            recognition={recognitionResult}
            segmentation={segmentationResult}
            comprehension={comprehensionResult}
            speed={speedResult}
            summary={finalSummary}
            previousRun={previousRun}
            savedRecord={savedRecord}
            saveError={saveError}
            onBottleneckAction={handleBottleneckAction}
            onRunAnother={exitBattery}
          />
        )}
    </div>
  )
}
