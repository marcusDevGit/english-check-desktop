import {
  ArrowUpRight,
  Award,
  CheckCircle2,
  Eye,
  Headphones,
  Loader2,
  Play,
  RotateCcw,
  Square,
  Volume2
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type {
  AppLanguage,
  AudioFlashcardRating,
  SavedPhrase
} from '../../../../shared/ipc-contracts'
import { useSpeechSynthesis } from '../../hooks/useSpeechSynthesis'
import { getTranslations } from '../../i18n/translations'
import type { SupportedPlaybackRate } from '../../utils/audio-playback-sequence'
import { buildAudioFlashcardQueue } from '../../utils/phrasebook-audio-queue'
import { PlaybackRateSwitch } from '../audio/PlaybackRateSwitch'

interface AudioFlashcardsPlayerProps {
  language: AppLanguage
  phrases: readonly SavedPhrase[]
  onCardReviewed: (updated: SavedPhrase) => void
  onPracticePhrase: (phrase: string) => void
  onSessionRecorded?: () => void
  onExitToList: () => void
}

const RATING_OPTIONS: ReadonlyArray<{
  rating: AudioFlashcardRating
  keyHint: string
  tone: string
}> = [
  {
    rating: 1,
    keyHint: '1',
    tone: 'border-error/45 bg-error-container/20 text-error hover:bg-error-container/35'
  },
  {
    rating: 2,
    keyHint: '2',
    tone: 'border-tertiary/45 bg-tertiary-container/20 text-tertiary hover:bg-tertiary-container/35'
  },
  {
    rating: 3,
    keyHint: '3',
    tone: 'border-primary/45 bg-primary/15 text-primary hover:bg-primary/25'
  },
  {
    rating: 4,
    keyHint: '4',
    tone: 'border-secondary/45 bg-secondary-container/20 text-secondary hover:bg-secondary-container/35'
  }
]

export function AudioFlashcardsPlayer({
  language,
  phrases,
  onCardReviewed,
  onPracticePhrase,
  onSessionRecorded,
  onExitToList
}: AudioFlashcardsPlayerProps) {
  const t = getTranslations(language).phrasebook.flashcards
  const tPb = getTranslations(language).phrasebook
  const tts = useSpeechSynthesis('US', language)
  const { speak, stopSpeaking } = tts

  const [includeUpcoming, setIncludeUpcoming] = useState(false)
  const [queue, setQueue] = useState<SavedPhrase[]>(() =>
    buildAudioFlashcardQueue(phrases, { includeUpcoming: false })
  )
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isRevealed, setIsRevealed] = useState(false)
  const [playbackRate, setPlaybackRate] = useState<SupportedPlaybackRate>(1.0)
  const [autoPlay, setAutoPlay] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [reviewedCount, setReviewedCount] = useState(0)
  const [recognizedCount, setRecognizedCount] = useState(0)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const sessionStartRef = useRef<number>(Date.now())
  const loggedSessionRef = useRef<boolean>(false)

  const activeCard = queue[currentIndex] ?? null
  const isFinished = queue.length > 0 && currentIndex >= queue.length

  const startSession = useCallback(
    (allowUpcoming: boolean) => {
      stopSpeaking()
      setIncludeUpcoming(allowUpcoming)
      setQueue(buildAudioFlashcardQueue(phrases, { includeUpcoming: allowUpcoming }))
      setCurrentIndex(0)
      setIsRevealed(false)
      setReviewedCount(0)
      setRecognizedCount(0)
      setErrorMessage(null)
      sessionStartRef.current = Date.now()
      loggedSessionRef.current = false
    },
    [phrases, stopSpeaking]
  )

  useEffect(() => {
    return () => stopSpeaking()
  }, [stopSpeaking])

  // Prefetch the active card + next 2 cards silently into userData/tts-cache
  useEffect(() => {
    if (!activeCard) return
    let cancelled = false
    const upcomingSlice = queue.slice(currentIndex, currentIndex + 3)

    void (async () => {
      for (const card of upcomingSlice) {
        if (cancelled) break
        try {
          await window.englishChecks.getOfflineAudio({
            text: card.phrase,
            accent: 'US',
            voiceVariant: 'default'
          })
        } catch {
          // Best-effort warmup
        }
      }
    })()

    return () => {
      cancelled = true
    }
  }, [activeCard, currentIndex, queue])

  // Auto-play the active card's US audio when entering a new card
  useEffect(() => {
    if (!activeCard || !autoPlay) return
    speak(activeCard.phrase, 'US', playbackRate, { voiceVariant: 'default' })
  }, [activeCard?.id, autoPlay, playbackRate, speak])

  // Log 1 study session upon completing the review batch
  useEffect(() => {
    if (!isFinished || reviewedCount === 0 || loggedSessionRef.current) return
    loggedSessionRef.current = true
    const score = Math.round((recognizedCount / reviewedCount) * 100)
    const durationSeconds = Math.max(
      20,
      Math.round((Date.now() - sessionStartRef.current) / 1000)
    )
    void window.englishChecks
      .saveSession({ type: 'pronunciation', durationSeconds, score })
      .then((res) => {
        if (res.ok) onSessionRecorded?.()
      })
      .catch(() => {})
  }, [isFinished, onSessionRecorded, recognizedCount, reviewedCount])

  const handleTogglePlay = useCallback(() => {
    if (!activeCard) return
    if (tts.isSpeaking || tts.isLoadingAudio) {
      stopSpeaking()
      return
    }
    speak(activeCard.phrase, 'US', playbackRate, { voiceVariant: 'default' })
  }, [activeCard, playbackRate, speak, stopSpeaking, tts.isLoadingAudio, tts.isSpeaking])

  const handleRate = useCallback(
    async (rating: AudioFlashcardRating) => {
      if (!activeCard || isSubmitting) return
      setIsSubmitting(true)
      setErrorMessage(null)
      stopSpeaking()

      try {
        const res = await window.englishChecks.reviewPhrasebookAudio({
          id: activeCard.id,
          rating
        })
        if (res.ok) {
          onCardReviewed(res.data)
          setReviewedCount((prev) => prev + 1)
          if (rating >= 3) {
            setRecognizedCount((prev) => prev + 1)
          }
          setIsRevealed(false)
          setCurrentIndex((prev) => prev + 1)
        } else {
          setErrorMessage(res.error)
        }
      } finally {
        setIsSubmitting(false)
      }
    },
    [activeCard, isSubmitting, onCardReviewed, stopSpeaking]
  )

  // Keyboard shortcuts: Space = Play, Enter = Reveal, 1-4 = Rate when revealed
  useEffect(() => {
    if (!activeCard) return
    const onKeyDown = (event: KeyboardEvent): void => {
      const target = event.target as HTMLElement | null
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return

      if (event.code === 'Space') {
        event.preventDefault()
        handleTogglePlay()
      } else if (event.key === 'Enter' && !isRevealed) {
        event.preventDefault()
        setIsRevealed(true)
      } else if (isRevealed && ['1', '2', '3', '4'].includes(event.key)) {
        event.preventDefault()
        void handleRate(Number(event.key) as AudioFlashcardRating)
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [activeCard, handleRate, handleTogglePlay, isRevealed])

  const recognitionPercent = useMemo(() => {
    if (reviewedCount === 0) return 0
    return Math.round((recognizedCount / reviewedCount) * 100)
  }, [recognizedCount, reviewedCount])

  if (phrases.length === 0) {
    return (
      <div className="flex min-h-[260px] flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-surface-container-high bg-surface-container-low/60 p-6 text-center">
        <Headphones className="h-7 w-7 text-outline" />
        <p className="mt-2 text-xs font-semibold text-on-surface">{t.emptyPhrasebookTitle}</p>
        <p className="mt-1 max-w-md text-[11px] text-outline">{t.emptyPhrasebookHint}</p>
      </div>
    )
  }

  if (queue.length === 0) {
    return (
      <div className="flex min-h-[260px] flex-1 flex-col items-center justify-center gap-3 rounded-2xl border border-secondary/30 bg-surface-container-low p-6 text-center">
        <CheckCircle2 className="h-8 w-8 text-secondary" />
        <div>
          <p className="text-sm font-semibold text-on-surface">{t.allCaughtUpTitle}</p>
          <p className="mt-1 max-w-md text-xs text-on-surface-variant">{t.allCaughtUpHint}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => startSession(true)}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>{t.practiceAllBtn}</span>
          </button>
          <button
            type="button"
            onClick={onExitToList}
            className="rounded-xl bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-high"
          >
            {t.backToListBtn}
          </button>
        </div>
      </div>
    )
  }

  if (isFinished) {
    return (
      <section className="mx-auto flex w-full max-w-xl flex-col items-center gap-4 rounded-2xl border border-secondary/35 bg-surface-container-low p-6 text-center shadow-lg">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-secondary/15 text-secondary">
          <Award className="h-7 w-7" />
        </div>
        <div>
          <h3 className="text-base font-bold text-on-surface">{t.sessionDoneTitle}</h3>
          <p className="mt-1 text-xs text-on-surface-variant">
            {recognizedCount}/{reviewedCount} {t.recognizedSummarySuffix} ({recognitionPercent}%)
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={() => startSession(includeUpcoming)}
            className="flex items-center gap-1.5 rounded-xl bg-surface-container px-4 py-2 text-xs font-semibold text-on-surface hover:bg-surface-container-high"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>{t.reviewAgainBtn}</span>
          </button>
          <button
            type="button"
            onClick={onExitToList}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
          >
            {t.backToListBtn}
          </button>
        </div>
      </section>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col items-center justify-start gap-3 overflow-y-auto py-1">
      {errorMessage && (
        <div className="w-full max-w-2xl rounded-xl border border-error/30 bg-error-container/25 px-3 py-2 text-[11px] text-error">
          {errorMessage}
        </div>
      )}

      <section className="flex w-full max-w-2xl flex-col gap-4 rounded-2xl border border-surface-container-high bg-surface-container-low p-5 shadow-xl">
        {/* Card header */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-surface-container-high/50 pb-2.5">
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-primary/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
              {currentIndex + 1} / {queue.length}
            </span>
            <span className="rounded bg-surface-container px-2 py-0.5 font-mono text-[10px] text-outline">
              {tPb.sources[activeCard.source]}
            </span>
            {activeCard.audioAttemptsCount > 0 && (
              <span className="font-mono text-[10px] text-on-surface-variant">
                {activeCard.audioCorrectCount}/{activeCard.audioAttemptsCount}{' '}
                {t.cardHistorySuffix}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <label className="flex cursor-pointer items-center gap-1.5 text-[10px] text-on-surface-variant">
              <input
                type="checkbox"
                checked={autoPlay}
                onChange={(e) => setAutoPlay(e.target.checked)}
                className="accent-primary"
              />
              <span>{t.autoPlayLabel}</span>
            </label>
            <PlaybackRateSwitch rate={playbackRate} onChange={setPlaybackRate} />
          </div>
        </div>

        {/* Front: Audio First */}
        <div className="flex flex-col items-center gap-3 py-2 text-center">
          <p className="text-xs font-medium text-on-surface-variant">{t.frontPrompt}</p>

          <button
            type="button"
            onClick={handleTogglePlay}
            className="flex items-center gap-2.5 rounded-full bg-primary px-7 py-3.5 text-sm font-semibold text-on-primary shadow-md transition-all hover:brightness-110"
          >
            {tts.isLoadingAudio ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : tts.isSpeaking ? (
              <Square className="h-4 w-4 fill-current" />
            ) : (
              <Volume2 className="h-4 w-4" />
            )}
            <span>
              {tts.isLoadingAudio
                ? t.loadingAudio
                : tts.isSpeaking
                  ? t.stopAudio
                  : t.playAudioBtn}
            </span>
          </button>

          <span className="font-mono text-[10px] text-outline">{t.shortcutsHint}</span>
        </div>

        {/* Reveal or Back */}
        {!isRevealed ? (
          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => setIsRevealed(true)}
              className="flex items-center gap-2 rounded-xl bg-secondary-container px-5 py-2.5 text-xs font-semibold text-on-secondary-container shadow-sm transition-all hover:brightness-110"
            >
              <Eye className="h-4 w-4" />
              <span>{t.revealAnswerBtn}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-primary/25 bg-surface-container-lowest p-4">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-base font-bold text-on-surface">{activeCard.phrase}</p>
                {activeCard.ipa && (
                  <p className="mt-0.5 font-mono text-xs text-primary">{activeCard.ipa}</p>
                )}
                {activeCard.meaningPt && (
                  <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant">
                    {activeCard.meaningPt}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={() => onPracticePhrase(activeCard.phrase)}
                className="flex shrink-0 items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1.5 text-[10px] font-medium text-primary hover:bg-primary/15"
              >
                <span>{tPb.practiceInLab}</span>
                <ArrowUpRight className="h-3 w-3" />
              </button>
            </div>

            <div className="border-t border-surface-container-high/50 pt-3">
              <p className="mb-2 text-center text-[11px] font-medium text-outline">
                {t.ratePrompt}
              </p>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {RATING_OPTIONS.map(({ rating, keyHint, tone }) => (
                  <button
                    key={rating}
                    type="button"
                    disabled={isSubmitting}
                    onClick={() => void handleRate(rating)}
                    className={`flex flex-col items-center gap-0.5 rounded-xl border px-2.5 py-2 text-center transition-all disabled:opacity-40 ${tone}`}
                  >
                    <span className="text-xs font-semibold">
                      {t.ratings[rating].label}
                    </span>
                    <span className="font-mono text-[9px] opacity-80">
                      [{keyHint}] {t.ratings[rating].hint}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}
