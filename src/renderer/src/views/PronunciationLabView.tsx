import { useCallback, useEffect, useMemo, useState } from 'react'
import type {
  Accent,
  AnalyzePronunciationResponse,
  AppLanguage,
  DictationErrorCause,
  EvaluateRecallResponse,
  ExplainDictationResponse,
  LearningTrackProgress,
  PracticeItem,
  PreparePhraseResponse,
  PrepareWordResponse
} from '../../../shared/ipc-contracts'
import { DictationStageCard } from '../components/lab/DictationStageCard'
import { FeedbackPanel } from '../components/lab/FeedbackPanel'
import { LabAlertBanners } from '../components/lab/LabAlertBanners'
import { LabStatusFooter } from '../components/lab/LabStatusFooter'
import { LabToolbar, type LabMode } from '../components/lab/LabToolbar'
import { PhraseModeComposer } from '../components/lab/PhraseModeComposer'
import { SentenceFocusCard } from '../components/lab/SentenceFocusCard'
import {
  WordModeComposer,
  type WordPracticeTarget
} from '../components/lab/WordModeComposer'
import { useAudioRecorder } from '../hooks/useAudioRecorder'
import { useLabKeyboardShortcuts } from '../hooks/useLabKeyboardShortcuts'
import { useNativeCompare } from '../hooks/useNativeCompare'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { getTranslations } from '../i18n/translations'
import type { SupportedPlaybackRate } from '../utils/audio-playback-sequence'
import {
  evaluateDictation,
  extractSaveableMissedWords,
  type DictationEvaluationResult
} from '../utils/dictation-diff'

interface PronunciationLabViewProps {
  language: AppLanguage
  selectedTrackId?: number | null
  onSelectTrackId?: (trackId: number | null) => void
  selectedPracticeItemId?: number | null
  initialPhrase?: string | null
  onConsumedInitialPhrase?: () => void
  onSessionRecorded?: () => void
}

export function PronunciationLabView({
  language,
  selectedTrackId = null,
  onSelectTrackId,
  selectedPracticeItemId,
  initialPhrase = null,
  onConsumedInitialPhrase,
  onSessionRecorded
}: PronunciationLabViewProps) {
  const t = getTranslations(language).lab

  const [tracks, setTracks] = useState<LearningTrackProgress[]>([])
  const [items, setItems] = useState<PracticeItem[]>([])
  const [selectedCategory, setSelectedCategory] = useState<string>('All')
  const [currentIndex, setCurrentIndex] = useState<number>(0)
  const [accent, setAccent] = useState<Accent>('US')
  const [playbackRate, setPlaybackRate] = useState<SupportedPlaybackRate>(1.0)
  const [isLooping, setIsLooping] = useState(false)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [isEvaluatingRecall, setIsEvaluatingRecall] = useState(false)
  const [analysisResult, setAnalysisResult] =
    useState<AnalyzePronunciationResponse | null>(null)
  const [recallResult, setRecallResult] = useState<EvaluateRecallResponse | null>(null)
  const [recallAnswer, setRecallAnswer] = useState('')
  const [isSentenceHidden, setIsSentenceHidden] = useState(false)
  const [analysisNotice, setAnalysisNotice] = useState<string | null>(null)
  const [labMode, setLabMode] = useState<LabMode>('drill')
  const [hasUkSeed, setHasUkSeed] = useState(false)
  const [phraseInput, setPhraseInput] = useState('')
  const [phraseContextInput, setPhraseContextInput] = useState('')
  const [preparedPhrase, setPreparedPhrase] = useState<PreparePhraseResponse | null>(null)
  const [savedCustomItem, setSavedCustomItem] = useState<PracticeItem | null>(null)
  const [savePhraseNotice, setSavePhraseNotice] = useState<'saved' | 'exists' | null>(null)
  const [isPreparingPhrase, setIsPreparingPhrase] = useState(false)
  const [isSavingPhrase, setIsSavingPhrase] = useState(false)
  const [wordInput, setWordInput] = useState('')
  const [wordContextInput, setWordContextInput] = useState('')
  const [preparedWord, setPreparedWord] = useState<PrepareWordResponse | null>(null)
  const [wordPracticeTarget, setWordPracticeTarget] =
    useState<WordPracticeTarget>('word')
  const [savedWordItem, setSavedWordItem] = useState<PracticeItem | null>(null)
  const [saveWordNotice, setSaveWordNotice] = useState<'saved' | 'exists' | null>(null)
  const [isPreparingWord, setIsPreparingWord] = useState(false)
  const [isSavingWord, setIsSavingWord] = useState(false)
  const [dictationInput, setDictationInput] = useState('')
  const [dictationPlayCount, setDictationPlayCount] = useState(0)
  const [dictationRevealed, setDictationRevealed] = useState(false)
  const [dictationResult, setDictationResult] =
    useState<DictationEvaluationResult | null>(null)
  const [dictationErrorCause, setDictationErrorCause] =
    useState<DictationErrorCause | null>(null)
  const [dictationAiExplanation, setDictationAiExplanation] =
    useState<ExplainDictationResponse | null>(null)
  const [isExplainingDictation, setIsExplainingDictation] = useState(false)

  const recorder = useAudioRecorder(language)
  const { toggleRecording, clearRecording, playRecording, stopPlayback } = recorder
  const tts = useSpeechSynthesis(accent, language)
  const { speak, stopSpeaking } = tts
  const { comparePhase, stopCompare, toggleCompare } = useNativeCompare({
    speak,
    stopSpeaking,
    playRecording,
    stopPlayback
  })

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

  useEffect(() => {
    if (!initialPhrase) return
    const trimmed = initialPhrase.trim()
    const isSingleWord = trimmed.length > 0 && !/\s/.test(trimmed)

    if (isSingleWord) {
      setLabMode('word')
      setWordInput(trimmed)
      setWordContextInput('')
      setPreparedWord(null)
      setWordPracticeTarget('word')
      setSavedWordItem(null)
      setSaveWordNotice(null)
    } else {
      setLabMode('phrase')
      setPhraseInput(trimmed)
      setPhraseContextInput('')
      setPreparedPhrase(null)
      setSavedCustomItem(null)
      setSavePhraseNotice(null)
    }

    setAccent('US')
    setIsSentenceHidden(false)
    setAnalysisResult(null)
    setRecallResult(null)
    setAnalysisNotice(null)
    onConsumedInitialPhrase?.()
  }, [initialPhrase, onConsumedInitialPhrase])

  const handleSpeakWord = useCallback(
    (word: string) => {
      if (recorder.isRecording) return
      stopCompare()
      setIsLooping(false)
      tts.speak(word, 'US', playbackRate)
    },
    [playbackRate, recorder.isRecording, stopCompare, tts]
  )

  const activeDrillItem = filteredItems[currentIndex] ?? filteredItems[0] ?? null

  const customPhraseItem = useMemo<PracticeItem | null>(() => {
    if (savedCustomItem) {
      return items.find((item) => item.id === savedCustomItem.id) ?? savedCustomItem
    }
    if (!preparedPhrase) return null
    return {
      id: 0,
      trackId: null,
      activityType: 'pronunciation',
      sentence: preparedPhrase.sentence,
      ipa: preparedPhrase.ipa,
      category: preparedPhrase.category,
      promptPt: preparedPhrase.promptPt,
      contrastHint: preparedPhrase.contrastHint,
      orderIndex: 99,
      attemptsCount: 0,
      lastScore: null,
      nextReviewAt: null,
      fsrsState: 'new',
      fsrsStability: 0,
      fsrsDifficulty: 0,
      fsrsReps: 0,
      fsrsLapses: 0,
      lastReviewedAt: null
    }
  }, [items, preparedPhrase, savedCustomItem])

  const customWordItem = useMemo<PracticeItem | null>(() => {
    if (!preparedWord) return null
    const targetSentence =
      wordPracticeTarget === 'example'
        ? preparedWord.exampleSentence
        : preparedWord.word

    if (savedWordItem && savedWordItem.sentence === targetSentence) {
      return items.find((item) => item.id === savedWordItem.id) ?? savedWordItem
    }

    return {
      id: 0,
      trackId: null,
      activityType: 'pronunciation',
      sentence: targetSentence,
      ipa:
        wordPracticeTarget === 'example' ? preparedWord.exampleIpa : preparedWord.ipa,
      category: preparedWord.category,
      promptPt:
        wordPracticeTarget === 'example'
          ? preparedWord.exampleTranslationPt
          : `${preparedWord.meaningPt} (${preparedWord.syllables})`,
      contrastHint: preparedWord.pronunciationTip,
      orderIndex: 99,
      attemptsCount: 0,
      lastScore: null,
      nextReviewAt: null,
      fsrsState: 'new',
      fsrsStability: 0,
      fsrsDifficulty: 0,
      fsrsReps: 0,
      fsrsLapses: 0,
      lastReviewedAt: null
    }
  }, [items, preparedWord, savedWordItem, wordPracticeTarget])

  const currentItem =
    labMode === 'phrase'
      ? customPhraseItem
      : labMode === 'word'
        ? customWordItem
        : activeDrillItem

  const resetDictationAttempt = useCallback(() => {
    setDictationInput('')
    setDictationPlayCount(0)
    setDictationRevealed(false)
    setDictationResult(null)
    setDictationErrorCause(null)
    setDictationAiExplanation(null)
    setAnalysisNotice(null)
  }, [])

  useEffect(() => {
    if ((labMode !== 'drill' && labMode !== 'dictation') || !activeDrillItem) return
    stopSpeaking()
    stopCompare()
    setIsLooping(false)
    const shouldHideByDefault =
      activeDrillItem.activityType === 'shadowing' ||
      activeDrillItem.activityType === 'active_recall'
    setIsSentenceHidden(shouldHideByDefault)
    setRecallAnswer('')
    setRecallResult(null)
    setAnalysisResult(null)
    setAnalysisNotice(null)
    resetDictationAttempt()
  }, [activeDrillItem?.id, labMode, resetDictationAttempt, stopCompare, stopSpeaking])

  // Warm full dictation sentence audio as soon as a sentence opens in Dictation mode.
  useEffect(() => {
    if (labMode !== 'dictation' || !activeDrillItem?.sentence) return
    void window.englishChecks
      .getOfflineAudio({ text: activeDrillItem.sentence, accent: 'US' })
      .catch(() => {})
  }, [activeDrillItem?.sentence, labMode])

  // Warm missed/substituted word clips gently (2 concurrent) right after LCS grading.
  useEffect(() => {
    if (labMode !== 'dictation' || !dictationResult) return
    const words = extractSaveableMissedWords(dictationResult).slice(0, 8)
    if (words.length === 0) return

    let cancelled = false
    let nextIndex = 0

    const runWorker = async (): Promise<void> => {
      while (!cancelled) {
        const current = nextIndex
        if (current >= words.length) break
        nextIndex += 1
        try {
          await window.englishChecks.getOfflineAudio({
            text: words[current]!,
            accent: 'US'
          })
        } catch {
          // Best-effort cache warmup; clicks still retry or fall back to SAPI.
        }
      }
    }

    const concurrency = Math.min(2, words.length)
    for (let i = 0; i < concurrency; i += 1) {
      void runWorker()
    }

    return () => {
      cancelled = true
    }
  }, [dictationResult, labMode])

  useEffect(() => {
    let cancelled = false

    if (labMode !== 'drill' || !activeDrillItem) {
      setHasUkSeed(false)
      setAccent('US')
      return
    }

    void window.englishChecks
      .hasUkSeedAudio({ text: activeDrillItem.sentence })
      .then((res) => {
        if (cancelled) return
        const available = res.ok && res.data
        setHasUkSeed(available)
        if (!available) {
          setAccent('US')
        }
      })
      .catch(() => {
        if (cancelled) return
        setHasUkSeed(false)
        setAccent('US')
      })

    return () => {
      cancelled = true
    }
  }, [activeDrillItem?.sentence, labMode])

  const resetCurrentAttempt = useCallback(() => {
    stopCompare()
    clearRecording()
    setAnalysisResult(null)
    setRecallResult(null)
    setAnalysisNotice(null)
  }, [clearRecording, stopCompare])

  const handleToggleRecording = useCallback(async () => {
    stopCompare()
    if (!recorder.isRecording) {
      tts.stopSpeaking()
      setIsLooping(false)
    }
    await toggleRecording()
  }, [recorder.isRecording, stopCompare, toggleRecording, tts])

  const handleChangeLabMode = useCallback(
    (nextMode: LabMode) => {
      if (nextMode === labMode) return
      tts.stopSpeaking()
      setIsLooping(false)
      resetCurrentAttempt()
      setLabMode(nextMode)
      if (nextMode === 'phrase' || nextMode === 'word' || nextMode === 'dictation') {
        setAccent('US')
        setIsSentenceHidden(false)
      }
      if (nextMode === 'dictation') {
        resetDictationAttempt()
      }
    },
    [labMode, resetCurrentAttempt, resetDictationAttempt, tts]
  )

  const goToNextExercise = useCallback(() => {
    if ((labMode !== 'drill' && labMode !== 'dictation') || filteredItems.length <= 1) return
    resetCurrentAttempt()
    resetDictationAttempt()
    setCurrentIndex((prev) => (prev + 1) % filteredItems.length)
  }, [filteredItems.length, labMode, resetCurrentAttempt, resetDictationAttempt])

  const shuffleExercise = useCallback(() => {
    if ((labMode !== 'drill' && labMode !== 'dictation') || filteredItems.length <= 1) return
    resetCurrentAttempt()
    resetDictationAttempt()
    const nextIdx = Math.floor(Math.random() * filteredItems.length)
    setCurrentIndex(nextIdx === currentIndex ? (nextIdx + 1) % filteredItems.length : nextIdx)
  }, [currentIndex, filteredItems.length, labMode, resetCurrentAttempt, resetDictationAttempt])

  const handlePreparePhrase = useCallback(async () => {
    const trimmed = phraseInput.trim()
    if (trimmed.length < 2 || isPreparingPhrase) return

    tts.stopSpeaking()
    resetCurrentAttempt()
    setIsPreparingPhrase(true)

    try {
      const result = await window.englishChecks.preparePhrase({
        sentence: trimmed,
        customContextPt: phraseContextInput.trim() || undefined
      })

      if (result.ok) {
        setPreparedPhrase(result.data)
        setPhraseInput(result.data.sentence)
        setSavedCustomItem(null)
        setSavePhraseNotice(null)
        setIsSentenceHidden(false)
      } else {
        setAnalysisNotice(result.error)
      }
    } finally {
      setIsPreparingPhrase(false)
    }
  }, [isPreparingPhrase, phraseContextInput, phraseInput, resetCurrentAttempt, tts])

  const handleSavePhraseToDeck = useCallback(async () => {
    if (!preparedPhrase || isSavingPhrase) return
    setIsSavingPhrase(true)
    setAnalysisNotice(null)

    try {
      const result = await window.englishChecks.saveCustomPhrase({
        sentence: preparedPhrase.sentence,
        ipa: preparedPhrase.ipa,
        category: preparedPhrase.category,
        promptPt: preparedPhrase.promptPt,
        contrastHint: preparedPhrase.contrastHint,
        activityType: 'pronunciation'
      })

      if (result.ok) {
        setSavedCustomItem(result.data.item)
        setSavePhraseNotice(result.data.alreadyExists ? 'exists' : 'saved')
        void loadPracticeItems()
        onSessionRecorded?.()
      } else {
        setAnalysisNotice(result.error)
      }
    } finally {
      setIsSavingPhrase(false)
    }
  }, [isSavingPhrase, loadPracticeItems, onSessionRecorded, preparedPhrase])

  const handleClearPhrase = useCallback(() => {
    tts.stopSpeaking()
    resetCurrentAttempt()
    setPhraseInput('')
    setPhraseContextInput('')
    setPreparedPhrase(null)
    setSavedCustomItem(null)
    setSavePhraseNotice(null)
  }, [resetCurrentAttempt, tts])

  const handlePrepareWord = useCallback(async () => {
    const trimmed = wordInput.trim()
    if (!trimmed || isPreparingWord) return

    tts.stopSpeaking()
    resetCurrentAttempt()
    setIsPreparingWord(true)

    try {
      const result = await window.englishChecks.prepareWord({
        word: trimmed,
        customContextPt: wordContextInput.trim() || undefined
      })

      if (result.ok) {
        setPreparedWord(result.data)
        setWordInput(result.data.word)
        setWordPracticeTarget('word')
        setSavedWordItem(null)
        setSaveWordNotice(null)
        setIsSentenceHidden(false)
      } else {
        setAnalysisNotice(result.error)
      }
    } finally {
      setIsPreparingWord(false)
    }
  }, [isPreparingWord, resetCurrentAttempt, tts, wordContextInput, wordInput])

  const handleSaveWordToDeck = useCallback(async () => {
    if (!preparedWord || isSavingWord) return
    setIsSavingWord(true)
    setAnalysisNotice(null)

    const isExample = wordPracticeTarget === 'example'
    try {
      const result = await window.englishChecks.saveCustomPhrase({
        sentence: isExample ? preparedWord.exampleSentence : preparedWord.word,
        ipa: isExample ? preparedWord.exampleIpa : preparedWord.ipa,
        category: preparedWord.category,
        promptPt: isExample
          ? preparedWord.exampleTranslationPt
          : `${preparedWord.meaningPt} (${preparedWord.syllables})`,
        contrastHint: preparedWord.pronunciationTip,
        activityType: 'pronunciation'
      })

      if (result.ok) {
        setSavedWordItem(result.data.item)
        setSaveWordNotice(result.data.alreadyExists ? 'exists' : 'saved')
        void loadPracticeItems()
        onSessionRecorded?.()
      } else {
        setAnalysisNotice(result.error)
      }
    } finally {
      setIsSavingWord(false)
    }
  }, [
    isSavingWord,
    loadPracticeItems,
    onSessionRecorded,
    preparedWord,
    wordPracticeTarget
  ])

  const handleClearWord = useCallback(() => {
    tts.stopSpeaking()
    resetCurrentAttempt()
    setWordInput('')
    setWordContextInput('')
    setPreparedWord(null)
    setWordPracticeTarget('word')
    setSavedWordItem(null)
    setSaveWordNotice(null)
  }, [resetCurrentAttempt, tts])

  const handleChangeWordPracticeTarget = useCallback(
    (target: WordPracticeTarget) => {
      if (target === wordPracticeTarget) return
      tts.stopSpeaking()
      setIsLooping(false)
      resetCurrentAttempt()
      setWordPracticeTarget(target)
      setSavedWordItem(null)
      setSaveWordNotice(null)
    },
    [resetCurrentAttempt, tts, wordPracticeTarget]
  )

  const handleToggleDictationSpeak = useCallback(() => {
    if (!activeDrillItem) return
    stopCompare()
    if (tts.isSpeaking) {
      tts.stopSpeaking()
      return
    }
    setDictationPlayCount((prev) => prev + 1)
    tts.speak(activeDrillItem.sentence, 'US', playbackRate)
  }, [activeDrillItem, playbackRate, stopCompare, tts])

  const handleCheckDictation = useCallback(() => {
    if (!activeDrillItem || !dictationInput.trim()) return
    const evaluation = evaluateDictation(activeDrillItem.sentence, dictationInput)
    setDictationResult(evaluation)
    setDictationErrorCause(null)
    setDictationAiExplanation(null)
    setAnalysisNotice(null)

    if (activeDrillItem.id > 0) {
      void window.englishChecks
        .updatePracticeReview({
          itemId: activeDrillItem.id,
          score: evaluation.score
        })
        .then((res) => {
          if (res.ok) {
            void loadPracticeItems()
            onSessionRecorded?.()
          }
        })
        .catch(() => {
          // Keep local evaluation visible even if persistence fails
        })
    }
  }, [activeDrillItem, dictationInput, loadPracticeItems, onSessionRecorded])

  const handleExplainDictationWithAi = useCallback(async () => {
    if (!activeDrillItem || !dictationResult || isExplainingDictation) return
    setIsExplainingDictation(true)
    setAnalysisNotice(null)

    try {
      const res = await window.englishChecks.explainDictation({
        expectedSentence: activeDrillItem.sentence,
        userTranscript: dictationInput.trim(),
        missingWords: dictationResult.missingWords,
        wrongWords: dictationResult.wrongWords,
        errorCause: dictationErrorCause ?? undefined
      })
      if (res.ok) {
        setDictationAiExplanation(res.data)
      } else {
        setAnalysisNotice(res.error)
      }
    } finally {
      setIsExplainingDictation(false)
    }
  }, [
    activeDrillItem,
    dictationErrorCause,
    dictationInput,
    dictationResult,
    isExplainingDictation
  ])

  const handleSaveDictationToPhrasebook = useCallback(
    async (payload: {
      phrase: string
      ipa?: string | null
      meaningPt?: string | null
    }): Promise<'saved' | 'exists' | 'error'> => {
      const res = await window.englishChecks.savePhrasebookItem({
        phrase: payload.phrase,
        ipa: payload.ipa ?? null,
        meaningPt: payload.meaningPt ?? null,
        tag: 'listening',
        source: 'dictation'
      })
      if (!res.ok) {
        setAnalysisNotice(res.error)
        return 'error'
      }
      return res.data.alreadyExists ? 'exists' : 'saved'
    },
    []
  )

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
      practiceItemId: currentItem.id > 0 ? currentItem.id : undefined,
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
    onToggleRecording: handleToggleRecording,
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
        labMode={labMode}
        onChangeLabMode={handleChangeLabMode}
        devices={recorder.devices}
        selectedDeviceId={recorder.selectedDeviceId}
        onSelectDevice={recorder.setSelectedDeviceId}
        onRefreshDevices={() => void recorder.refreshDevices()}
        isRecording={recorder.isRecording}
        isMonitoringMic={recorder.isMonitoringMic}
        onToggleMicMonitor={() => void recorder.toggleMicMonitor()}
        inputLevel={recorder.inputLevel}
        accent={accent}
        showUkToggle={hasUkSeed}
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

      {labMode === 'phrase' && (
        <PhraseModeComposer
          language={language}
          phraseInput={phraseInput}
          contextInput={phraseContextInput}
          onChangePhraseInput={setPhraseInput}
          onChangeContextInput={setPhraseContextInput}
          onPreparePhrase={() => void handlePreparePhrase()}
          isPreparing={isPreparingPhrase}
          hasPreparedPhrase={Boolean(preparedPhrase)}
          savedItem={savedCustomItem}
          saveNotice={savePhraseNotice}
          isSavingToDeck={isSavingPhrase}
          onSaveToDeck={() => void handleSavePhraseToDeck()}
          onClear={handleClearPhrase}
        />
      )}

      {labMode === 'word' && (
        <WordModeComposer
          language={language}
          wordInput={wordInput}
          contextInput={wordContextInput}
          onChangeWordInput={setWordInput}
          onChangeContextInput={setWordContextInput}
          onPrepareWord={() => void handlePrepareWord()}
          isPreparing={isPreparingWord}
          preparedWord={preparedWord}
          practiceTarget={wordPracticeTarget}
          onChangePracticeTarget={handleChangeWordPracticeTarget}
          onSpeakText={handleSpeakWord}
          isSpeakingDisabled={recorder.isRecording}
          savedItem={savedWordItem}
          saveNotice={saveWordNotice}
          isSavingToDeck={isSavingWord}
          onSaveToDeck={() => void handleSaveWordToDeck()}
          onClear={handleClearWord}
        />
      )}

      <LabAlertBanners
        recorderError={recorder.error}
        voiceWarning={tts.voiceWarning}
        analysisNotice={analysisNotice}
      />

      {labMode === 'dictation' ? (
        <DictationStageCard
          language={language}
          item={activeDrillItem}
          playbackRate={playbackRate}
          onChangePlaybackRate={setPlaybackRate}
          isSpeaking={tts.isSpeaking}
          isLoadingAudio={tts.isLoadingAudio}
          playCount={dictationPlayCount}
          activeVoiceLabel={tts.activeVoiceLabel}
          transcriptInput={dictationInput}
          onChangeTranscriptInput={setDictationInput}
          isRevealed={dictationRevealed}
          result={dictationResult}
          selectedErrorCause={dictationErrorCause}
          onSelectErrorCause={setDictationErrorCause}
          onSaveToPhrasebook={handleSaveDictationToPhrasebook}
          aiExplanation={dictationAiExplanation}
          isExplainingAi={isExplainingDictation}
          onToggleSpeak={handleToggleDictationSpeak}
          onSpeakWord={handleSpeakWord}
          onCheckDictation={handleCheckDictation}
          onRevealAnswer={() => setDictationRevealed(true)}
          onRetry={resetDictationAttempt}
          onExplainWithAi={() => void handleExplainDictationWithAi()}
          onNextExercise={goToNextExercise}
        />
      ) : (
        <>
          <SentenceFocusCard
            language={language}
            item={currentItem}
            accent={accent}
            playbackRate={playbackRate}
            onChangePlaybackRate={setPlaybackRate}
            isSpeaking={tts.isSpeaking}
            isLoadingAudio={tts.isLoadingAudio}
            isLooping={isLooping}
            onToggleLoop={() => {
              setIsLooping((prev) => {
                const next = !prev
                if (!next && tts.isSpeaking) {
                  tts.stopSpeaking()
                }
                return next
              })
            }}
            onToggleSpeak={() => {
              if (!currentItem) return
              stopCompare()
              if (tts.isSpeaking) {
                tts.stopSpeaking()
              } else {
                tts.speak(currentItem.sentence, accent, playbackRate, { loop: isLooping })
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
            comparePhase={comparePhase}
            liveSamples={recorder.liveSamples}
            recordedPeaks={recorder.recordedPeaks}
            durationMs={recorder.durationMs}
            hasAudioBytes={Boolean(recorder.audioBytes)}
            mimeType={recorder.mimeType}
            captureQuality={recorder.captureQuality}
            isAnalyzing={isAnalyzing}
            onToggleRecording={() => void handleToggleRecording()}
            onTogglePlayRecording={() => {
              stopCompare()
              if (recorder.isPlayingRecording) {
                recorder.stopPlayback()
              } else {
                recorder.playRecording()
              }
            }}
            onToggleCompare={() => {
              if (!currentItem) return
              setIsLooping(false)
              toggleCompare(currentItem.sentence, accent, playbackRate)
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
            onSpeakWord={handleSpeakWord}
            isSpeakingDisabled={recorder.isRecording}
            onNextExercise={labMode === 'drill' ? goToNextExercise : undefined}
          />
        </>
      )}

      <LabStatusFooter drillsCount={items.length} t={t} />
    </div>
  )
}
