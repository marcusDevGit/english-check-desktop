import { useCallback, useEffect, useMemo, useState } from 'react'
import type {
  Accent,
  AnalyzePronunciationResponse,
  AppLanguage,
  EvaluateRecallResponse,
  LearningTrackProgress,
  PracticeItem
} from '../../../shared/ipc-contracts'
import { FeedbackPanel } from '../components/lab/FeedbackPanel'
import { LabAlertBanners } from '../components/lab/LabAlertBanners'
import { LabStatusFooter } from '../components/lab/LabStatusFooter'
import { LabToolbar } from '../components/lab/LabToolbar'
import { SentenceFocusCard } from '../components/lab/SentenceFocusCard'
import { useAudioRecorder } from '../hooks/useAudioRecorder'
import { useLabKeyboardShortcuts } from '../hooks/useLabKeyboardShortcuts'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { getTranslations } from '../i18n/translations'

interface PronunciationLabViewProps {
  language: AppLanguage
  selectedTrackId?: number | null
  onSelectTrackId?: (trackId: number | null) => void
  selectedPracticeItemId?: number | null
  onSessionRecorded?: () => void
}

export function PronunciationLabView({
  language,
  selectedTrackId = null,
  onSelectTrackId,
  selectedPracticeItemId,
  onSessionRecorded
}: PronunciationLabViewProps) {
  const t = getTranslations(language).lab

  const [tracks, setTracks] = useState<LearningTrackProgress[]>([])
  const [items, setItems] = useState<PracticeItem[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [currentIndex, setCurrentIndex] = useState<number>(0)
  const [accent, setAccent] = useState<Accent>('US')
  const [playbackRate, setPlaybackRate] = useState<1.0 | 0.8>(1.0)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isEvaluatingRecall, setIsEvaluatingRecall] = useState(false)
  const [analysisResult, setAnalysisResult] =
    useState<AnalyzePronunciationResponse | null>(null)
  const [recallResult, setRecallResult] = useState<EvaluateRecallResponse | null>(null)
  const [recallAnswer, setRecallAnswer] = useState('')
  const [isSentenceHidden, setIsSentenceHidden] = useState(false)
  const [analysisNotice, setAnalysisNotice] = useState<string | null>(null)

  const recorder = useAudioRecorder(language)
  const { toggleRecording, clearRecording } = recorder
  const tts = useSpeechSynthesis(accent, language)

  const loadPracticeItems = useCallback(async () => {
    try {
      const [itemsRes, tracksRes] = await Promise.all([
        window.englishChecks.getPracticeItems(),
        window.englishChecks.getTracks()
      ])
      if (itemsRes.ok) {
        setItems(itemsRes.data)
      }
      if (tracksRes.ok) {
        setTracks(tracksRes.data)
      }
    } catch {
      // Keep empty state gracefully if IPC fails
    }
  }, [])

  useEffect(() => {
    void loadPracticeItems()
  }, [loadPracticeItems])

  const trackScopedItems = useMemo(() => {
    if (!selectedTrackId) return items
    return items.filter((item) => item.trackId === selectedTrackId)
  }, [items, selectedTrackId])

  const categories = useMemo(() => {
    const unique = Array.from(new Set(trackScopedItems.map((item) => item.category)))
    return ['All', ...unique]
  }, [trackScopedItems])

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return trackScopedItems
    return trackScopedItems.filter((item) => item.category === selectedCategory)
  }, [selectedCategory, trackScopedItems])

  useEffect(() => {
    if (!selectedPracticeItemId || filteredItems.length === 0) return
    setSelectedCategory('All')
    const idx = trackScopedItems.findIndex((item) => item.id === selectedPracticeItemId)
    if (idx >= 0) {
      setCurrentIndex(idx)
    }
  }, [filteredItems.length, selectedPracticeItemId, trackScopedItems])

  const currentItem = filteredItems[currentIndex] ?? filteredItems[0] ?? null

  useEffect(() => {
    if (!currentItem) return
    const shouldHideByDefault =
      currentItem.activityType === 'shadowing' ||
      currentItem.activityType === 'active_recall'
    setIsSentenceHidden(shouldHideByDefault)
    setRecallAnswer('')
    setRecallResult(null)
    setAnalysisResult(null)
    setAnalysisNotice(null)
  }, [currentItem?.id])

  const resetCurrentAttempt = useCallback(() => {
    clearRecording()
    setAnalysisResult(null)
    setRecallResult(null)
    setAnalysisNotice(null)
  }, [clearRecording])

  const goToNextExercise = useCallback(() => {
    if (filteredItems.length <= 1) return
    resetCurrentAttempt()
    setCurrentIndex((prev) => (prev + 1) % filteredItems.length)
  }, [filteredItems.length, resetCurrentAttempt])

  const shuffleExercise = useCallback(() => {
    if (filteredItems.length <= 1) return
    resetCurrentAttempt()
    const nextIdx = Math.floor(Math.random() * filteredItems.length)
    setCurrentIndex(nextIdx === currentIndex ? (nextIdx + 1) % filteredItems.length : nextIdx)
  }, [currentIndex, filteredItems.length, resetCurrentAttempt])

  const handleAnalyze = useCallback(async () => {
    if (!currentItem || !recorder.audioBytes || !recorder.mimeType) return
    setIsAnalyzing(true)
    setAnalysisNotice(null)
    setRecallResult(null)

    const result = await window.englishChecks.analyzePronunciation({
      audio: recorder.audioBytes,
      mimeType: recorder.mimeType,
      targetText: currentItem.sentence,
      accent,
      practiceItemId: currentItem.id,
      durationSeconds: Math.max(1, Math.round(recorder.durationMs / 1000))
    })

    setIsAnalyzing(false)
    if (result.ok) {
      setAnalysisResult(result.data)
      setIsSentenceHidden(false)
      void loadPracticeItems()
      onSessionRecorded?.()
    } else {
      setAnalysisNotice(result.error)
    }
  }, [
    accent,
    currentItem,
    loadPracticeItems,
    onSessionRecorded,
    recorder.audioBytes,
    recorder.durationMs,
    recorder.mimeType
  ])

  const handleEvaluateRecall = useCallback(async () => {
    if (!currentItem || !currentItem.promptPt || !recallAnswer.trim() || isEvaluatingRecall) {
      return
    }
    setIsEvaluatingRecall(true)
    setAnalysisNotice(null)
    setAnalysisResult(null)

    const result = await window.englishChecks.evaluateRecall({
      promptPt: currentItem.promptPt,
      expectedEnglish: currentItem.sentence,
      userAnswer: recallAnswer.trim(),
      practiceItemId: currentItem.id
    })

    setIsEvaluatingRecall(false)
    if (result.ok) {
      setRecallResult(result.data)
      setIsSentenceHidden(false)
      void loadPracticeItems()
      onSessionRecorded?.()
    } else {
      setAnalysisNotice(result.error)
    }
  }, [currentItem, isEvaluatingRecall, loadPracticeItems, onSessionRecorded, recallAnswer])

  useLabKeyboardShortcuts({
    onToggleRecording: toggleRecording,
    onShuffle: shuffleExercise,
    onRetry: resetCurrentAttempt,
    onNext: goToNextExercise
  })

  const sentenceWords = useMemo(() => {
    if (!currentItem) return []
    return currentItem.sentence.split(/\s+/).filter(Boolean)
  }, [currentItem])

  return (
    <div className="relative flex min-h-full w-full flex-col justify-between gap-2.5 overflow-x-hidden p-3">
      <div className="pointer-events-none absolute -top-32 -left-20 h-72 w-72 rounded-full bg-primary/10 blur-3xl" />
      <div className="pointer-events-none absolute top-1/3 -right-32 h-64 w-64 rounded-full bg-secondary/10 blur-3xl" />

      <LabToolbar
        language={language}
        devices={recorder.devices}
        selectedDeviceId={recorder.selectedDeviceId}
        onSelectDevice={recorder.setSelectedDeviceId}
        onRefreshDevices={() => void recorder.refreshDevices()}
        isRecording={recorder.isRecording}
        inputLevel={recorder.inputLevel}
        accent={accent}
        onSelectAccent={setAccent}
        tracks={tracks}
        selectedTrackId={selectedTrackId}
        onSelectTrack={(nextTrackId) => {
          onSelectTrackId?.(nextTrackId)
          setSelectedCategory('All')
          setCurrentIndex(0)
          resetCurrentAttempt()
        }}
        categories={categories}
        selectedCategory={selectedCategory}
        onSelectCategory={(category) => {
          setSelectedCategory(category)
          setCurrentIndex(0)
          resetCurrentAttempt()
        }}
        onShuffle={shuffleExercise}
        onNext={goToNextExercise}
      />

      <LabAlertBanners
        recorderError={recorder.error}
        voiceWarning={tts.voiceWarning}
        analysisNotice={analysisNotice}
      />

      <SentenceFocusCard
        language={language}
        item={currentItem}
        accent={accent}
        playbackRate={playbackRate}
        onChangePlaybackRate={setPlaybackRate}
        isSpeaking={tts.isSpeaking}
        isLoadingAudio={tts.isLoadingAudio}
        onToggleSpeak={() => {
          if (!currentItem) return
          if (tts.isSpeaking) {
            tts.stopSpeaking()
          } else {
            tts.speak(currentItem.sentence, accent, playbackRate)
          }
        }}
        activeVoiceLabel={tts.activeVoiceLabel}
        isSentenceHidden={isSentenceHidden}
        onToggleHideSentence={() => setIsSentenceHidden((prev) => !prev)}
        recallAnswer={recallAnswer}
        onChangeRecallAnswer={setRecallAnswer}
        isEvaluatingRecall={isEvaluatingRecall}
        onEvaluateRecall={() => void handleEvaluateRecall()}
        isRecording={recorder.isRecording}
        isPlayingRecording={recorder.isPlayingRecording}
        liveSamples={recorder.liveSamples}
        recordedPeaks={recorder.recordedPeaks}
        durationMs={recorder.durationMs}
        hasAudioBytes={Boolean(recorder.audioBytes)}
        mimeType={recorder.mimeType}
        isAnalyzing={isAnalyzing}
        onToggleRecording={() => void toggleRecording()}
        onTogglePlayRecording={() => {
          if (recorder.isPlayingRecording) {
            recorder.stopPlayback()
          } else {
            recorder.playRecording()
          }
        }}
        onRetry={resetCurrentAttempt}
        onAnalyze={() => void handleAnalyze()}
      />

      <FeedbackPanel
        language={language}
        accent={accent}
        category={currentItem?.category}
        sentenceWords={sentenceWords}
        isSentenceHidden={isSentenceHidden}
        analysisResult={analysisResult}
        recallResult={recallResult}
        onNextExercise={goToNextExercise}
      />

      <LabStatusFooter drillsCount={items.length} t={t} />
    </div>
  )
}
