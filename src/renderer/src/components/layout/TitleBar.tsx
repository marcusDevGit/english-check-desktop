import { Flame, HelpCircle, Minus, Pause, Play, RotateCcw, Settings, SpellCheck, Square, X } from 'lucide-react'
import { useState } from 'react'
import type { AppLanguage, PomodoroState } from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'

interface TitleBarProps {
  appVersion: string
  streakDays: number
  language: AppLanguage
  pomodoro: PomodoroState
  onStartPomodoro: () => void
  onPausePomodoro: () => void
  onResetPomodoro: () => void
  onOpenPomodoro: () => void
  onOpenGuide: () => void
  onOpenSettings: () => void
}

function formatTimer(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function TitleBar({
  appVersion,
  streakDays,
  language,
  pomodoro,
  onStartPomodoro,
  onPausePomodoro,
  onResetPomodoro,
  onOpenPomodoro,
  onOpenGuide,
  onOpenSettings
}: TitleBarProps) {
  const t = getTranslations(language).titleBar
  const [isMaximized, setIsMaximized] = useState(false)

  const handleToggleMaximize = async (): Promise<void> => {
    const result = await window.englishChecks.toggleMaximizeWindow()
    if (result.ok) {
      setIsMaximized(result.data.maximized)
    }
  }

  const isRunning = pomodoro.status === 'running'
  const isDefaultIdle =
    pomodoro.mode === 'focus' &&
    pomodoro.status === 'idle' &&
    pomodoro.remainingSeconds === pomodoro.totalSeconds
  const modeLabelMap = {
    focus: t.focus,
    short_break: t.breakLabel,
    long_break: t.longBreakLabel
  } as const
  const modeLabel = modeLabelMap[pomodoro.mode]
  const cycleIndicator = `${pomodoro.completedFocusCycles}/${pomodoro.config.cyclesUntilLongBreak}`

  return (
    <header className="app-drag fixed top-0 right-0 left-0 z-50 flex h-10 items-center justify-between border-b border-surface-container-high bg-surface-container-lowest px-2 select-none">
      <div className="flex items-center gap-3 pl-2">
        <div className="flex items-center gap-2">
          <SpellCheck className="h-[18px] w-[18px] text-primary" />
          <span className="text-xs font-semibold tracking-wide text-on-surface">
            English Checks
          </span>
        </div>
        <span className="rounded bg-surface-container-high px-1.5 py-0.5 font-mono text-[10px] font-medium tracking-wider text-on-surface-variant uppercase">
          {appVersion ? `v${appVersion}` : 'v...'}
        </span>
      </div>

      <div className="app-no-drag flex items-center gap-3">
        <div className="flex items-center gap-1 rounded bg-surface-container px-2 py-0.5 text-xs font-medium text-tertiary">
          <Flame className="h-3.5 w-3.5 text-tertiary" />
          <span>
            {streakDays} {t.days}
          </span>
        </div>

        <div
          className={`flex items-center gap-1.5 rounded border px-2 py-0.5 font-mono text-xs transition-colors ${
            isRunning
              ? 'border-primary/40 bg-primary/10 text-on-surface'
              : 'border-transparent bg-surface-container text-on-surface-variant'
          }`}
        >
          <button
            type="button"
            onClick={onOpenPomodoro}
            title={t.pomodoroTooltip}
            aria-label={t.openPomodoroAria}
            className="flex items-center gap-2 rounded px-1 py-0.5 transition-colors hover:bg-surface-container-high hover:text-primary"
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                isRunning
                  ? pomodoro.mode === 'focus'
                    ? 'animate-pulse bg-primary'
                    : 'animate-pulse bg-secondary'
                  : 'bg-outline/50'
              }`}
            />
            <span className="font-semibold text-on-surface">
              {formatTimer(pomodoro.remainingSeconds)}
            </span>
            <span className="text-[10px] text-outline">•</span>
            <span
              className={
                pomodoro.mode !== 'focus' ? 'text-secondary' : 'text-on-surface-variant'
              }
            >
              {modeLabel}
            </span>
            <span className="text-[10px] text-outline" title={t.cycleTooltip}>
              {cycleIndicator}
            </span>
          </button>
          <button
            type="button"
            onClick={isRunning ? onPausePomodoro : onStartPomodoro}
            title={isRunning ? t.pomodoroPause : t.pomodoroStart}
            aria-label={isRunning ? t.pomodoroPause : t.pomodoroStart}
            className="flex items-center rounded p-0.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-primary"
          >
            {isRunning ? (
              <Pause className="h-3.5 w-3.5 text-primary" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
          </button>
          <button
            type="button"
            disabled={isDefaultIdle}
            onClick={onResetPomodoro}
            title={t.pomodoroReset}
            aria-label={t.pomodoroReset}
            className="flex items-center rounded p-0.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3 w-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenGuide}
          title={t.guideTitle}
          className="flex items-center gap-1 rounded bg-surface-container px-2 py-0.5 text-[11px] font-medium text-primary transition-colors hover:bg-surface-container-high"
        >
          <HelpCircle className="h-3.5 w-3.5" />
          <span>{t.guideLabel}</span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title={t.settingsTitle}
          className="flex h-6 w-6 items-center justify-center rounded text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>

      <div className="app-no-drag -mr-2 flex h-full items-center">
        <button
          type="button"
          onClick={() => void window.englishChecks.minimizeWindow()}
          aria-label={t.minimize}
          className="flex h-10 w-11 items-center justify-center text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={() => void handleToggleMaximize()}
          aria-label={isMaximized ? t.restore : t.maximize}
          className="flex h-10 w-11 items-center justify-center text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
        >
          <Square className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => void window.englishChecks.closeWindow()}
          title={t.close}
          aria-label={t.close}
          className="flex h-10 w-11 items-center justify-center text-outline transition-colors hover:bg-error-container hover:text-on-error-container"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </header>
  )
}
