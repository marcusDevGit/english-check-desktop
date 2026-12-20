import { useCallback, useEffect, useRef, useState } from 'react'
import {
  DEFAULT_POMODORO_CONFIG,
  type AppLanguage,
  type PomodoroState
} from '../../shared/ipc-contracts'
import { StudyGuideModal } from './components/help/StudyGuideModal'
import { SidebarRail, type StudioView } from './components/layout/SidebarRail'
import { TitleBar } from './components/layout/TitleBar'
import { PomodoroModal } from './components/pomodoro/PomodoroModal'
import { SettingsModal } from './components/settings/SettingsModal'
import { GuidedListeningView } from './views/GuidedListeningView'
import { PhrasebookView } from './views/PhrasebookView'
import { ProgressStatsView } from './views/ProgressStatsView'
import { PronunciationLabView } from './views/PronunciationLabView'
import { QuickCheckOverlayView } from './views/QuickCheckOverlayView'
import { ReviewDeckView } from './views/ReviewDeckView'
import { RoleplaySimulatorView } from './views/RoleplaySimulatorView'
import { TracksView } from './views/TracksView'
import { WritingCheckView } from './views/WritingCheckView'

const DEFAULT_POMODORO_STATE: PomodoroState = {
  mode: 'focus',
  status: 'idle',
  remainingSeconds: DEFAULT_POMODORO_CONFIG.focusMinutes * 60,
  totalSeconds: DEFAULT_POMODORO_CONFIG.focusMinutes * 60,
  completedFocusCycles: 0,
  config: { ...DEFAULT_POMODORO_CONFIG }
}

export default function App() {
  const [isQuickCheckRoute] = useState(
    () =>
      window.location.hash === '#/quick-check' ||
      window.location.hash === '#quick-check'
  )
  const [language, setLanguage] = useState<AppLanguage>('pt-BR')
  const [appVersion, setAppVersion] = useState<string>('')
  const [activeView, setActiveView] = useState<StudioView>('pronunciation-lab')
  const [streakDays, setStreakDays] = useState<number>(0)
  const [pomodoroState, setPomodoroState] = useState<PomodoroState>(
    DEFAULT_POMODORO_STATE
  )
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isGuideOpen, setIsGuideOpen] = useState(false)
  const [isPomodoroOpen, setIsPomodoroOpen] = useState(false)
  const [selectedTrackId, setSelectedTrackId] = useState<number | null>(null)
  const [selectedLabItemId, setSelectedLabItemId] = useState<number | null>(null)
  const [initialLabPhrase, setInitialLabPhrase] = useState<string | null>(null)
  const [dataRevision, setDataRevision] = useState(0)
  const prevPomodoroRef = useRef<PomodoroState>(DEFAULT_POMODORO_STATE)

  useEffect(() => {
    let active = true
    window.englishChecks
      .getSettingsStatus()
      .then((res) => {
        if (active && res.ok) {
          setLanguage(res.data.language)
          setAppVersion(res.data.appVersion)
        }
      })
      .catch(() => {
        // Keep pt-BR default
      })

    const unsubscribe = window.englishChecks.onSettingsUpdated((status) => {
      if (active) {
        setLanguage(status.language)
        setAppVersion(status.appVersion)
      }
    })

    return () => {
      active = false
      unsubscribe()
    }
  }, [])

  const refreshStreak = useCallback(() => {
    if (isQuickCheckRoute) return
    window.englishChecks
      .getStats()
      .then((res) => {
        if (res.ok) {
          setStreakDays(res.data.currentStreakDays)
        }
      })
      .catch(() => {
        // Keep 0 streak gracefully
      })
  }, [isQuickCheckRoute])

  useEffect(() => {
    refreshStreak()
  }, [refreshStreak])

  useEffect(() => {
    if (isQuickCheckRoute) return
    let active = true

    window.englishChecks
      .getPomodoroState()
      .then((res) => {
        if (active && res.ok) {
          prevPomodoroRef.current = res.data
          setPomodoroState(res.data)
        }
      })
      .catch(() => {
        // Keep default idle state
      })

    const unsubscribePomodoro = window.englishChecks.onPomodoroTick((nextState) => {
      if (!active) return
      const prev = prevPomodoroRef.current
      if (
        prev.mode === 'focus' &&
        prev.status === 'running' &&
        nextState.mode !== 'focus'
      ) {
        refreshStreak()
      }
      prevPomodoroRef.current = nextState
      setPomodoroState(nextState)
    })

    return () => {
      active = false
      unsubscribePomodoro()
    }
  }, [isQuickCheckRoute, refreshStreak])

  const handleStartPomodoro = (): void => {
    void window.englishChecks.startPomodoro().then((res) => {
      if (res.ok) {
        prevPomodoroRef.current = res.data
        setPomodoroState(res.data)
      }
    })
  }

  const handlePausePomodoro = (): void => {
    void window.englishChecks.pausePomodoro().then((res) => {
      if (res.ok) {
        prevPomodoroRef.current = res.data
        setPomodoroState(res.data)
      }
    })
  }

  const handleResetPomodoro = (): void => {
    void window.englishChecks.resetPomodoro().then((res) => {
      if (res.ok) {
        prevPomodoroRef.current = res.data
        setPomodoroState(res.data)
      }
    })
  }

  if (isQuickCheckRoute) {
    return <QuickCheckOverlayView language={language} />
  }

  const handlePracticeFromDeck = (itemId: number): void => {
    setSelectedTrackId(null)
    setInitialLabPhrase(null)
    setSelectedLabItemId(itemId)
    setActiveView('pronunciation-lab')
  }

  const handlePracticeWordFromDeck = (word: string): void => {
    setSelectedTrackId(null)
    setSelectedLabItemId(null)
    setInitialLabPhrase(word)
    setActiveView('pronunciation-lab')
  }

  const handleOpenTrackItem = (trackId: number, itemId: number | null): void => {
    setSelectedTrackId(trackId)
    setInitialLabPhrase(null)
    setSelectedLabItemId(itemId)
    setActiveView('pronunciation-lab')
  }

  const handleDatabaseRestored = useCallback(() => {
    setSelectedTrackId(null)
    setSelectedLabItemId(null)
    setInitialLabPhrase(null)
    setDataRevision((prev) => prev + 1)
    refreshStreak()
  }, [refreshStreak])

  return (
    <div className="h-screen overflow-hidden bg-surface-dim text-on-surface">
      <TitleBar
        appVersion={appVersion}
        streakDays={streakDays}
        language={language}
        pomodoro={pomodoroState}
        onStartPomodoro={handleStartPomodoro}
        onPausePomodoro={handlePausePomodoro}
        onResetPomodoro={handleResetPomodoro}
        onOpenPomodoro={() => setIsPomodoroOpen(true)}
        onOpenGuide={() => setIsGuideOpen(true)}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />
      <SidebarRail
        activeView={activeView}
        language={language}
        onSelectView={setActiveView}
      />

      <div className="h-full pl-[184px] pt-10">
        <main key={dataRevision} className="h-full overflow-y-auto bg-surface-dim">
          {activeView === 'pronunciation-lab' && (
            <PronunciationLabView
              language={language}
              selectedTrackId={selectedTrackId}
              onSelectTrackId={setSelectedTrackId}
              selectedPracticeItemId={selectedLabItemId}
              initialPhrase={initialLabPhrase}
              onConsumedInitialPhrase={() => setInitialLabPhrase(null)}
              onSessionRecorded={refreshStreak}
            />
          )}

          {activeView === 'guided-listening' && (
            <GuidedListeningView
              language={language}
              onSessionRecorded={refreshStreak}
              onOpenPronunciationLab={() => setActiveView('pronunciation-lab')}
            />
          )}

          {activeView === 'tracks' && (
            <TracksView
              language={language}
              onOpenTrackItem={handleOpenTrackItem}
              onSessionRecorded={refreshStreak}
            />
          )}

          {activeView === 'roleplay-simulator' && (
            <RoleplaySimulatorView
              language={language}
              onSessionRecorded={refreshStreak}
            />
          )}

          {activeView === 'writing-check' && (
            <WritingCheckView
              language={language}
              onSessionRecorded={refreshStreak}
            />
          )}

          {activeView === 'review-deck' && (
            <ReviewDeckView
              language={language}
              onPracticeItem={handlePracticeFromDeck}
              onPracticeWord={handlePracticeWordFromDeck}
            />
          )}

          {activeView === 'phrasebook' && (
            <PhrasebookView
              language={language}
              onPracticePhrase={handlePracticeWordFromDeck}
              onSessionRecorded={refreshStreak}
            />
          )}

          {activeView === 'progress-stats' && (
            <ProgressStatsView
              language={language}
              onOpenListening={() => setActiveView('guided-listening')}
              onOpenPhrasebook={() => setActiveView('phrasebook')}
            />
          )}
        </main>
      </div>

      <StudyGuideModal
        isOpen={isGuideOpen}
        language={language}
        activeView={activeView}
        onNavigateView={setActiveView}
        onClose={() => setIsGuideOpen(false)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        language={language}
        onLanguageChanged={setLanguage}
        onDatabaseRestored={handleDatabaseRestored}
        onClose={() => setIsSettingsOpen(false)}
      />

      <PomodoroModal
        isOpen={isPomodoroOpen}
        language={language}
        pomodoro={pomodoroState}
        onStartPomodoro={handleStartPomodoro}
        onPausePomodoro={handlePausePomodoro}
        onResetPomodoro={handleResetPomodoro}
        onPomodoroStateChanged={(nextState) => {
          prevPomodoroRef.current = nextState
          setPomodoroState(nextState)
        }}
        onClose={() => setIsPomodoroOpen(false)}
      />
    </div>
  )
}
