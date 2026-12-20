import {
  Activity,
  ArrowLeft,
  Headphones,
  Loader2,
  Play,
  Sparkles
} from 'lucide-react'
import { useCallback, useEffect, useRef, useState } from 'react'
import type {
  AppLanguage,
  GuidedListeningLevel,
  GuidedListeningSession,
  VoiceVariant
} from '../../../shared/ipc-contracts'
import {
  DialogueListenPane,
  type ListeningPlaybackRate
} from '../components/listening/DialogueListenPane'
import {
  GuidedApplyPane,
  type GuidedListeningStepId
} from '../components/listening/GuidedApplyPane'
import { ImportAudioPanel } from '../components/listening/ImportAudioPanel'
import { ListeningDiagnosticPanel } from '../components/listening/ListeningDiagnosticPanel'
import type { ImportedRealAudio } from '../components/listening/RealAudioPlayer'
import { GUIDED_LISTENING_SEED_SESSIONS } from '../data/guided-listening-seed'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { getTranslations } from '../i18n/translations'

interface GuidedListeningViewProps {
  language: AppLanguage
  onSessionRecorded?: () => void
  onOpenPronunciationLab?: () => void
}

const LEVELS: readonly GuidedListeningLevel[] = ['A1', 'A2', 'B1', 'B2']

type ListeningStudioMode = 'guided' | 'diagnostic'

type ListeningPlaybackSource =
  | { kind: 'turn'; turnIndex: number }
  | { kind: 'snippet'; key: string; relatedTurnIndex: number | null }

export function GuidedListeningView({
  language,
  onSessionRecorded,
  onOpenPronunciationLab
}: GuidedListeningViewProps) {
  const t = getTranslations(language).listening
  const isPt = language === 'pt-BR'
  const tts = useSpeechSynthesis('US', language)
  const { speak, stopSpeaking } = tts

  const [studioMode, setStudioMode] = useState<ListeningStudioMode>('guided')
  const [sessions, setSessions] = useState<GuidedListeningSession[]>(() => [
    ...GUIDED_LISTENING_SEED_SESSIONS
  ])
  const [activeSession, setActiveSession] = useState<GuidedListeningSession | null>(null)
  const [activeStep, setActiveStep] = useState<GuidedListeningStepId>('context')
  const [activeTurnIndex, setActiveTurnIndex] = useState<number | null>(null)
  const [playbackSource, setPlaybackSource] = useState<ListeningPlaybackSource | null>(null)
  const [highlightedTurnIndex, setHighlightedTurnIndex] = useState<number | null>(null)
  const [isPlayingAll, setIsPlayingAll] = useState(false)
  const [isTranscriptVisible, setIsTranscriptVisible] = useState(false)
  const [playbackRate, setPlaybackRate] = useState<ListeningPlaybackRate>(1.0)
  const [mainIdeaSelection, setMainIdeaSelection] = useState<number | null>(null)
  const [detailSelections, setDetailSelections] = useState<Record<number, number>>({})
  const [isCompleted, setIsCompleted] = useState(false)
  const [chunkPrefetchProgress, setChunkPrefetchProgress] = useState<{
    ready: number
    total: number
  } | null>(null)

  // AI session generator & Real Audio import
  const [topicInput, setTopicInput] = useState('')
  const [selectedLevel, setSelectedLevel] = useState<GuidedListeningLevel>('B1')
  const [isGenerating, setIsGenerating] = useState(false)
  const [importTopicHint, setImportTopicHint] = useState('')
  const [importLevel, setImportLevel] = useState<GuidedListeningLevel>('B1')
  const [isImportingAudio, setIsImportingAudio] = useState(false)
  const [importedAudioMap, setImportedAudioMap] = useState<
    Record<string, ImportedRealAudio>
  >({})
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const playAllSeqRef = useRef(0)
  const sessionStartRef = useRef<number>(Date.now())

  const stopAllPlayback = useCallback(() => {
    playAllSeqRef.current += 1
    setIsPlayingAll(false)
    setPlaybackSource(null)
    stopSpeaking()
  }, [stopSpeaking])

  useEffect(() => {
    const handleImportRealAudio = async (): Promise<void> => {
    if (isImportingAudio) return
    setIsImportingAudio(true)
    setErrorMessage(null)

    try {
      const res = await window.englishChecks.importGuidedListeningAudio({
        level: importLevel,
        topicHint: importTopicHint.trim() || undefined
      })
      if (res.ok) {
        if (!res.data.cancelled) {
          const { session, audioBytes, mimeType, fileName } = res.data
          setImportedAudioMap((prev) => ({
            ...prev,
            [session.id]: { fileName, mimeType, bytes: audioBytes }
          }))
          setSessions((prev) => [session, ...prev])
          setImportTopicHint('')
          openSession(session)
        }
      } else {
        setErrorMessage(res.error)
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.importAudio.importError)
    } finally {
      setIsImportingAudio(false)
    }
  }

  return () => {
      playAllSeqRef.current += 1
      stopSpeaking()
    }
  }, [stopSpeaking])

  // Warm the offline TTS cache for chunks gently (2 concurrent) only when entering the Chunks step.
  useEffect(() => {
    if (!activeSession || activeStep !== 'chunks') {
      setChunkPrefetchProgress(null)
      return
    }

    const seen = new Set<string>()
    const queue: Array<{ text: string; voiceVariant: VoiceVariant }> = []
    for (const turn of activeSession.turns) {
      for (const chunk of turn.chunks) {
        const key = `${turn.voiceVariant}:${chunk.chunk.trim().toLowerCase()}`
        if (!seen.has(key)) {
          seen.add(key)
          queue.push({ text: chunk.chunk, voiceVariant: turn.voiceVariant })
        }
      }
    }

    if (queue.length === 0) {
      setChunkPrefetchProgress(null)
      return
    }

    let cancelled = false
    let nextIndex = 0
    let readyCount = 0
    setChunkPrefetchProgress({ ready: 0, total: queue.length })

    const runWorker = async (): Promise<void> => {
      while (!cancelled) {
        const current = nextIndex
        if (current >= queue.length) break
        nextIndex += 1
        const item = queue[current]!
        try {
          await window.englishChecks.getOfflineAudio({
            text: item.text,
            accent: 'US',
            voiceVariant: item.voiceVariant
          })
        } catch {
          // Best-effort warmup; individual clicks still retry or fall back to SAPI.
        }
        if (!cancelled) {
          readyCount += 1
          setChunkPrefetchProgress({ ready: readyCount, total: queue.length })
        }
      }
    }

    const concurrency = Math.min(2, queue.length)
    for (let i = 0; i < concurrency; i += 1) {
      void runWorker()
    }

    const handleImportRealAudio = async (): Promise<void> => {
    if (isImportingAudio) return
    setIsImportingAudio(true)
    setErrorMessage(null)

    try {
      const res = await window.englishChecks.importGuidedListeningAudio({
        level: importLevel,
        topicHint: importTopicHint.trim() || undefined
      })
      if (res.ok) {
        if (!res.data.cancelled) {
          const { session, audioBytes, mimeType, fileName } = res.data
          setImportedAudioMap((prev) => ({
            ...prev,
            [session.id]: { fileName, mimeType, bytes: audioBytes }
          }))
          setSessions((prev) => [session, ...prev])
          setImportTopicHint('')
          openSession(session)
        }
      } else {
        setErrorMessage(res.error)
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.importAudio.importError)
    } finally {
      setIsImportingAudio(false)
    }
  }

  return () => {
      cancelled = true
    }
  }, [activeSession, activeStep])

  const openSession = useCallback(
    (session: GuidedListeningSession) => {
      stopAllPlayback()
      setActiveSession(session)
      setActiveStep('context')
      setActiveTurnIndex(null)
      setHighlightedTurnIndex(null)
      setIsTranscriptVisible(false)
      setMainIdeaSelection(null)
      setDetailSelections({})
      setIsCompleted(false)
      setErrorMessage(null)
      sessionStartRef.current = Date.now()
    },
    [stopAllPlayback]
  )

  const handleSelectStep = useCallback((step: GuidedListeningStepId) => {
    setActiveStep(step)
    setHighlightedTurnIndex(null)
    if (step === 'transcript') {
      setIsTranscriptVisible(true)
    }
  }, [])

  const playTurnAt = useCallback(
    (index: number, continueSequence: boolean, seqToken?: number) => {
      if (!activeSession) return
      const turn = activeSession.turns[index]
      if (!turn) {
        setIsPlayingAll(false)
        setPlaybackSource(null)
        setActiveTurnIndex(null)
        return
      }

      const token = seqToken ?? ++playAllSeqRef.current
      setActiveTurnIndex(index)
      setHighlightedTurnIndex(null)
      setPlaybackSource({ kind: 'turn', turnIndex: index })
      setIsPlayingAll(continueSequence)

      speak(turn.text, 'US', playbackRate, {
        voiceVariant: turn.voiceVariant,
        onEnded: () => {
          if (playAllSeqRef.current !== token) return
          if (continueSequence && index + 1 < activeSession.turns.length) {
            playTurnAt(index + 1, true, token)
          } else {
            setIsPlayingAll(false)
            setPlaybackSource(null)
          }
        },
        onError: () => {
          if (playAllSeqRef.current === token) {
            setIsPlayingAll(false)
            setPlaybackSource(null)
          }
        }
      })
    },
    [activeSession, playbackRate, speak]
  )

  const playingTurnIndex =
    playbackSource?.kind === 'turn' && (tts.isSpeaking || tts.isLoadingAudio)
      ? playbackSource.turnIndex
      : null

  const activeSnippetKey =
    playbackSource?.kind === 'snippet' && (tts.isSpeaking || tts.isLoadingAudio)
      ? playbackSource.key
      : null

  const handlePlaySingleTurn = useCallback(
    (index: number) => {
      if (playingTurnIndex === index) {
        stopAllPlayback()
        return
      }
      playTurnAt(index, false)
    },
    [playTurnAt, playingTurnIndex, stopAllPlayback]
  )

  const handleTogglePlayAll = useCallback(() => {
    if (!activeSession) return
    if (isPlayingAll) {
      stopAllPlayback()
      return
    }
    const startIndex =
      activeTurnIndex !== null && activeTurnIndex < activeSession.turns.length
        ? activeTurnIndex
        : 0
    playTurnAt(startIndex, true)
  }, [activeSession, activeTurnIndex, isPlayingAll, playTurnAt, stopAllPlayback])

  const handlePrevTurn = useCallback(() => {
    if (!activeSession) return
    const nextIdx = activeTurnIndex !== null ? Math.max(0, activeTurnIndex - 1) : 0
    playTurnAt(nextIdx, isPlayingAll)
  }, [activeSession, activeTurnIndex, isPlayingAll, playTurnAt])

  const handleNextTurn = useCallback(() => {
    if (!activeSession) return
    const nextIdx =
      activeTurnIndex !== null
        ? Math.min(activeSession.turns.length - 1, activeTurnIndex + 1)
        : 0
    playTurnAt(nextIdx, isPlayingAll)
  }, [activeSession, activeTurnIndex, isPlayingAll, playTurnAt])

  const handleSpeakSnippet = useCallback(
    (
      snippetKey: string,
      text: string,
      voiceVariant: VoiceVariant = 'default',
      relatedTurnIndex: number | null = null
    ) => {
      if (activeSnippetKey === snippetKey) {
        stopAllPlayback()
        return
      }

      const token = ++playAllSeqRef.current
      setIsPlayingAll(false)
      setHighlightedTurnIndex(relatedTurnIndex)
      setPlaybackSource({ kind: 'snippet', key: snippetKey, relatedTurnIndex })

      speak(text, 'US', playbackRate, {
        voiceVariant,
        onEnded: () => {
          if (playAllSeqRef.current === token) {
            setPlaybackSource(null)
          }
        },
        onError: () => {
          if (playAllSeqRef.current === token) {
            setPlaybackSource(null)
          }
        }
      })
    },
    [activeSnippetKey, playbackRate, speak, stopAllPlayback]
  )

  const handleSaveToPhrasebook = useCallback(
    async (phrase: string, meaningPt: string): Promise<boolean> => {
      const res = await window.englishChecks.savePhrasebookItem({
        phrase,
        meaningPt,
        tag: activeSession?.tag ?? 'general',
        source: 'manual'
      })
      return res.ok
    },
    [activeSession?.tag]
  )

  const handleCompleteSession = useCallback(
    async (score: number) => {
      if (isCompleted) return
      const durationSeconds = Math.max(
        30,
        Math.round((Date.now() - sessionStartRef.current) / 1000)
      )
      const res = await window.englishChecks.saveSession({
        type: 'pronunciation',
        durationSeconds,
        score
      })
      if (res.ok) {
        setIsCompleted(true)
        onSessionRecorded?.()
      } else {
        setErrorMessage(res.error)
      }
    },
    [isCompleted, onSessionRecorded]
  )

  const handleGenerateAiSession = async (): Promise<void> => {
    const trimmed = topicInput.trim()
    if (trimmed.length < 3 || isGenerating) return
    setIsGenerating(true)
    setErrorMessage(null)

    try {
      const res = await window.englishChecks.generateGuidedListening({
        topic: trimmed,
        level: selectedLevel
      })
      if (res.ok) {
        setSessions((prev) => [res.data, ...prev])
        setTopicInput('')
        openSession(res.data)
      } else {
        setErrorMessage(res.error)
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.generateError)
    } finally {
      setIsGenerating(false)
    }
  }

  const handleImportRealAudio = async (): Promise<void> => {
    if (isImportingAudio) return
    setIsImportingAudio(true)
    setErrorMessage(null)

    try {
      const res = await window.englishChecks.importGuidedListeningAudio({
        level: importLevel,
        topicHint: importTopicHint.trim() || undefined
      })
      if (res.ok) {
        if (!res.data.cancelled) {
          const { session, audioBytes, mimeType, fileName } = res.data
          setImportedAudioMap((prev) => ({
            ...prev,
            [session.id]: { fileName, mimeType, bytes: audioBytes }
          }))
          setSessions((prev) => [session, ...prev])
          setImportTopicHint('')
          openSession(session)
        }
      } else {
        setErrorMessage(res.error)
      }
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : t.importAudio.importError)
    } finally {
      setIsImportingAudio(false)
    }
  }

  return (
    <div className="flex h-full w-full flex-col gap-3 overflow-hidden p-3">
      {/* Header bar */}
      <section className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-surface-container-high bg-surface-container-low px-3.5 py-2 shadow-md">
        <div className="flex flex-wrap items-center gap-2">
          <Headphones className="h-4 w-4 text-primary" />
          <span className="text-xs font-semibold text-on-surface">{t.title}</span>

          <div className="ml-1 flex items-center rounded-lg bg-surface-container p-0.5">
            <button
              type="button"
              onClick={() => {
                stopAllPlayback()
                setStudioMode('guided')
              }}
              className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                studioMode === 'guided'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {t.modeGuided}
            </button>
            <button
              type="button"
              onClick={() => {
                stopAllPlayback()
                setStudioMode('diagnostic')
              }}
              className={`flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                studioMode === 'diagnostic'
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              <Activity className="h-3 w-3" />
              <span>{t.modeDiagnostic}</span>
            </button>
          </div>

          {studioMode === 'guided' && activeSession && (
            <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
              {isPt ? activeSession.titlePt : activeSession.titleEn} • {activeSession.level}
            </span>
          )}
        </div>

        {studioMode === 'guided' && activeSession && (
          <button
            type="button"
            onClick={() => {
              stopAllPlayback()
              setActiveSession(null)
            }}
            className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1 text-[11px] font-medium text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>{t.backToCatalog}</span>
          </button>
        )}
      </section>

      {errorMessage && (
        <div className="rounded-xl border border-error/30 bg-error-container/25 px-3 py-2 text-[11px] text-error">
          {errorMessage}
        </div>
      )}

      {studioMode === 'diagnostic' ? (
        <ListeningDiagnosticPanel
          language={language}
          onOpenGuidedListening={() => setStudioMode('guided')}
          onOpenPronunciationLab={onOpenPronunciationLab}
          onSessionRecorded={onSessionRecorded}
        />
      ) : !activeSession ? (
        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-0.5">
          {/* AI Session Generator */}
          <section className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-surface-container-low p-3.5 shadow-sm">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              <h2 className="text-xs font-semibold text-on-surface">
                {t.generatorTitle}
              </h2>
            </div>
            <div className="grid grid-cols-1 gap-2 lg:grid-cols-12">
              <input
                type="text"
                value={topicInput}
                onChange={(e) => setTopicInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && topicInput.trim().length >= 3) {
                    e.preventDefault()
                    void handleGenerateAiSession()
                  }
                }}
                maxLength={160}
                placeholder={t.generatorPlaceholder}
                className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:border-primary focus:outline-none lg:col-span-8"
              />
              <select
                aria-label={t.levelLabel}
                value={selectedLevel}
                onChange={(e) => setSelectedLevel(e.target.value as GuidedListeningLevel)}
                className="rounded-lg border border-surface-container-high bg-surface-container-lowest px-2.5 py-2 text-xs text-on-surface focus:border-primary focus:outline-none lg:col-span-2"
              >
                {LEVELS.map((lvl) => (
                  <option key={lvl} value={lvl} className="bg-surface-container text-on-surface">
                    CEFR {lvl}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={topicInput.trim().length < 3 || isGenerating}
                onClick={() => void handleGenerateAiSession()}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 lg:col-span-2"
              >
                {isGenerating ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                <span>{isGenerating ? t.generating : t.generateBtn}</span>
              </button>
            </div>
          </section>

          {/* Import Real Human Audio Panel */}
          <ImportAudioPanel
            language={language}
            topicHint={importTopicHint}
            selectedLevel={importLevel}
            isImporting={isImportingAudio}
            onChangeTopicHint={setImportTopicHint}
            onChangeLevel={setImportLevel}
            onImportAudio={() => void handleImportRealAudio()}
          />

          {/* Curated Catalog */}
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
            {sessions.map((session) => (
              <article
                key={session.id}
                className="flex flex-col justify-between gap-2.5 rounded-xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-sm transition-colors hover:border-primary/40"
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-on-surface">
                      {isPt ? session.titlePt : session.titleEn}
                    </span>
                    <div className="flex shrink-0 items-center gap-1">
                      {importedAudioMap[session.id] && (
                        <span className="rounded bg-secondary/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-secondary">
                          {t.importAudio.realAudioTag}
                        </span>
                      )}
                      <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
                        {session.level}
                      </span>
                    </div>
                  </div>
                  <p className="text-[11px] leading-relaxed text-on-surface-variant">
                    {session.contextPt}
                  </p>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {session.keyExpressions.slice(0, 3).map((expr) => (
                      <span
                        key={expr.expression}
                        className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-[9px] text-outline"
                      >
                        {expr.expression}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => openSession(session)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container transition-all hover:brightness-110"
                >
                  <Play className="h-3 w-3 fill-current" />
                  <span>{t.startSessionBtn}</span>
                </button>
              </article>
            ))}
          </div>
        </div>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
          <DialogueListenPane
            language={language}
            session={activeSession}
            activeTurnIndex={activeTurnIndex}
            playingTurnIndex={playingTurnIndex}
            highlightedTurnIndex={highlightedTurnIndex}
            isLoadingAudio={tts.isLoadingAudio}
            isPlayingAll={isPlayingAll}
            isTranscriptVisible={isTranscriptVisible}
            playbackRate={playbackRate}
            onChangePlaybackRate={setPlaybackRate}
            onToggleTranscriptVisible={() => setIsTranscriptVisible((prev) => !prev)}
            onPlayTurn={handlePlaySingleTurn}
            onTogglePlayAll={handleTogglePlayAll}
            onPrevTurn={handlePrevTurn}
            onNextTurn={handleNextTurn}
            importedAudio={importedAudioMap[activeSession.id] ?? null}
            onBeforePlayRealAudio={stopAllPlayback}
          />

          <GuidedApplyPane
            language={language}
            session={activeSession}
            activeStep={activeStep}
            onSelectStep={handleSelectStep}
            mainIdeaSelection={mainIdeaSelection}
            onSelectMainIdea={setMainIdeaSelection}
            detailSelections={detailSelections}
            onSelectDetail={(qIdx, optIdx) =>
              setDetailSelections((prev) => ({ ...prev, [qIdx]: optIdx }))
            }
            isCompleted={isCompleted}
            playingTurnIndex={playingTurnIndex}
            activeSnippetKey={activeSnippetKey}
            isLoadingAudio={tts.isLoadingAudio}
            chunkPrefetchProgress={chunkPrefetchProgress}
            onPlayTurn={handlePlaySingleTurn}
            onSpeakSnippet={handleSpeakSnippet}
            onSaveToPhrasebook={handleSaveToPhrasebook}
            onCompleteSession={(score) => void handleCompleteSession(score)}
            onChooseAnother={() => {
              stopAllPlayback()
              setActiveSession(null)
            }}
          />
        </div>
      )}
    </div>
  )
}
