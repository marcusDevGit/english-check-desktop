import {
  CheckCircle2,
  Minus,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Target,
  Timer,
  X
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import {
  DEFAULT_POMODORO_CONFIG,
  type AppLanguage,
  type PomodoroConfig,
  type PomodoroState,
  type StudyStats
} from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'

interface PomodoroModalProps {
  isOpen: boolean
  language: AppLanguage
  pomodoro: PomodoroState
  onStartPomodoro: () => void
  onPausePomodoro: () => void
  onResetPomodoro: () => void
  onPomodoroStateChanged: (nextState: PomodoroState) => void
  onClose: () => void
}

const POMODORO_PRESETS: Array<{
  id: 'classic' | 'sprint' | 'short'
  config: PomodoroConfig
}> = [
  {
    id: 'classic',
    config: { ...DEFAULT_POMODORO_CONFIG }
  },
  {
    id: 'sprint',
    config: {
      focusMinutes: 45,
      shortBreakMinutes: 10,
      longBreakMinutes: 20,
      cyclesUntilLongBreak: 3,
      dailyGoalMinutes: 90
    }
  },
  {
    id: 'short',
    config: {
      focusMinutes: 15,
      shortBreakMinutes: 3,
      longBreakMinutes: 10,
      cyclesUntilLongBreak: 4,
      dailyGoalMinutes: 45
    }
  }
]

function configsEqual(a: PomodoroConfig, b: PomodoroConfig): boolean {
  return (
    a.focusMinutes === b.focusMinutes &&
    a.shortBreakMinutes === b.shortBreakMinutes &&
    a.longBreakMinutes === b.longBreakMinutes &&
    a.cyclesUntilLongBreak === b.cyclesUntilLongBreak &&
    a.dailyGoalMinutes === b.dailyGoalMinutes
  )
}

function formatCountdown(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function PomodoroModal({
  isOpen,
  language,
  pomodoro,
  onStartPomodoro,
  onPausePomodoro,
  onResetPomodoro,
  onPomodoroStateChanged,
  onClose
}: PomodoroModalProps) {
  const fullT = getTranslations(language)
  const t = fullT.pomodoroModal
  const tb = fullT.titleBar

  const [form, setForm] = useState<PomodoroConfig>({ ...pomodoro.config })
  const [stats, setStats] = useState<StudyStats | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error'
    text: string
  } | null>(null)
  const latestConfigRef = useRef<PomodoroConfig>(pomodoro.config)
  latestConfigRef.current = pomodoro.config

  useEffect(() => {
    if (!isOpen) return
    setForm({ ...latestConfigRef.current })
    setFeedback(null)
    void window.englishChecks.getStats().then((res) => {
      if (res.ok) {
        setStats(res.data)
      }
    })
  }, [isOpen])

  if (!isOpen) return null

  const isRunning = pomodoro.status === 'running'
  const isDefaultIdle =
    pomodoro.mode === 'focus' &&
    pomodoro.status === 'idle' &&
    pomodoro.remainingSeconds === pomodoro.totalSeconds

  const totalSeconds = Math.max(1, pomodoro.totalSeconds)
  const elapsedFraction = Math.min(
    1,
    Math.max(0, (totalSeconds - pomodoro.remainingSeconds) / totalSeconds)
  )
  const ringRadius = 40
  const ringCircumference = 2 * Math.PI * ringRadius
  const ringOffset = ringCircumference * (1 - elapsedFraction)

  const phaseStyle = {
    focus: {
      stroke: '#c0c1ff',
      badgeClass: 'bg-primary/15 text-primary',
      label: tb.focus
    },
    short_break: {
      stroke: '#4edea3',
      badgeClass: 'bg-secondary-container/25 text-secondary',
      label: tb.breakLabel
    },
    long_break: {
      stroke: '#ffb95f',
      badgeClass: 'bg-tertiary-container/25 text-tertiary',
      label: tb.longBreakLabel
    }
  }[pomodoro.mode]

  const todayMinutes = stats?.todayFocusMinutes ?? 0
  const goalPct = Math.min(
    100,
    Math.round((todayMinutes / Math.max(1, form.dailyGoalMinutes)) * 100)
  )

  const matchedPreset = POMODORO_PRESETS.find((preset) => configsEqual(form, preset.config))
  const activeProfileLabel = matchedPreset
    ? t.presetNames[matchedPreset.id]
    : t.customPresetName
  const isAlreadyDefault = configsEqual(form, DEFAULT_POMODORO_CONFIG)

  const handleSave = async (nextConfig: PomodoroConfig): Promise<void> => {
    if (isSaving) return
    setIsSaving(true)
    setFeedback(null)
    const res = await window.englishChecks.updatePomodoroConfig(nextConfig)
    setIsSaving(false)

    if (res.ok) {
      setForm({ ...res.data.config })
      onPomodoroStateChanged(res.data)
      setFeedback({ type: 'success', text: t.savedSuccess })
    } else {
      setFeedback({ type: 'error', text: res.error })
    }
  }

  const updateField = (
    key: keyof PomodoroConfig,
    value: number,
    min: number,
    max: number
  ): void => {
    const clamped = Math.min(max, Math.max(min, value))
    setForm((prev) => ({ ...prev, [key]: clamped }))
  }

  const sliders = [
    {
      key: 'focusMinutes' as const,
      id: 'modal-pomo-focus',
      label: t.focusMinutesLabel,
      unit: t.minutesUnit,
      min: 5,
      max: 90,
      step: 5
    },
    {
      key: 'shortBreakMinutes' as const,
      id: 'modal-pomo-short-break',
      label: t.shortBreakMinutesLabel,
      unit: t.minutesUnit,
      min: 1,
      max: 30,
      step: 1
    },
    {
      key: 'longBreakMinutes' as const,
      id: 'modal-pomo-long-break',
      label: t.longBreakMinutesLabel,
      unit: t.minutesUnit,
      min: 5,
      max: 60,
      step: 5
    },
    {
      key: 'cyclesUntilLongBreak' as const,
      id: 'modal-pomo-cycles',
      label: t.cyclesUntilLongBreakLabel,
      unit: t.cyclesUnit,
      min: 2,
      max: 8,
      step: 1
    },
    {
      key: 'dailyGoalMinutes' as const,
      id: 'modal-pomo-daily-goal',
      label: t.dailyGoalMinutesLabel,
      unit: t.minutesUnit,
      min: 10,
      max: 360,
      step: 10
    }
  ]

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pomodoro-modal-title"
    >
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-surface-container-high bg-surface-container-low p-4 shadow-2xl">
        <div className="flex items-start justify-between gap-3 border-b border-surface-container-high pb-2.5">
          <div className="flex items-start gap-2.5">
            <div className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-lg bg-primary/15 text-primary">
              <Timer className="h-4 w-4" />
            </div>
            <div>
              <h2 id="pomodoro-modal-title" className="text-sm font-semibold text-on-surface">
                {t.title}
              </h2>
              <p className="mt-0.5 text-xs text-on-surface-variant">{t.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeDialog}
            className="rounded-lg p-1 text-outline transition-colors hover:bg-surface-container hover:text-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-3 flex flex-col gap-2.5">
          {/* Interactive Live Timer Card */}
          <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
            <div className="flex flex-col items-center gap-3.5 sm:flex-row">
              <div className="relative flex h-24 w-24 shrink-0 items-center justify-center">
                <svg className="h-24 w-24 -rotate-90" viewBox="0 0 96 96" aria-hidden="true">
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke="#2a2a2c"
                    strokeWidth="6"
                  />
                  <circle
                    cx="48"
                    cy="48"
                    r={ringRadius}
                    fill="none"
                    stroke={phaseStyle.stroke}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={ringCircumference}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-300"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-xl font-bold text-on-surface">
                    {formatCountdown(pomodoro.remainingSeconds)}
                  </span>
                  <span className="font-mono text-[10px] text-outline">
                    {pomodoro.completedFocusCycles}/{pomodoro.config.cyclesUntilLongBreak}
                  </span>
                </div>
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-2 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${phaseStyle.badgeClass}`}
                  >
                    {phaseStyle.label}
                  </span>
                  <span className="rounded-full border border-surface-container-high bg-surface-container px-2 py-0.5 font-mono text-[10px] text-on-surface-variant">
                    {activeProfileLabel}
                  </span>
                  <div className="flex items-center gap-1" title={tb.cycleTooltip}>
                    {Array.from({ length: pomodoro.config.cyclesUntilLongBreak }).map(
                      (_, idx) => {
                        const completed = idx < pomodoro.completedFocusCycles
                        return (
                          <span
                            key={idx}
                            className={`h-2 w-2 rounded-full transition-colors ${
                              completed ? 'bg-primary' : 'bg-surface-container-high'
                            }`}
                          />
                        )
                      }
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                  <button
                    type="button"
                    onClick={isRunning ? onPausePomodoro : onStartPomodoro}
                    className="flex items-center gap-1.5 rounded-lg bg-primary-container px-3.5 py-1.5 text-xs font-semibold text-on-primary-container transition-all hover:brightness-110"
                  >
                    {isRunning ? (
                      <>
                        <Pause className="h-3.5 w-3.5" />
                        <span>{tb.pomodoroPause}</span>
                      </>
                    ) : (
                      <>
                        <Play className="h-3.5 w-3.5" />
                        <span>{tb.pomodoroStart}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={isDefaultIdle}
                    onClick={onResetPomodoro}
                    className="flex items-center gap-1.5 rounded-lg border border-surface-container-high bg-surface-container px-3 py-1.5 text-xs font-medium text-on-surface-variant transition-colors hover:text-on-surface disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>{tb.pomodoroReset}</span>
                  </button>
                </div>

                {/* Daily Goal Mini Progress */}
                <div className="rounded-lg bg-surface-container px-3 py-2">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="flex items-center gap-1 font-medium text-on-surface-variant">
                      <Target className="h-3 w-3 text-secondary" />
                      {t.dailyProgressLabel}
                    </span>
                    <span className="font-mono font-semibold text-on-surface">
                      {todayMinutes} / {form.dailyGoalMinutes} {t.minutesUnit} ({goalPct}%)
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
                    <div
                      className="h-full rounded-full bg-secondary transition-all duration-300"
                      style={{ width: `${goalPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Presets */}
          <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
            <p className="text-[11px] font-semibold text-on-surface">{t.presetsTitle}</p>
            <div className="mt-1.5 grid grid-cols-3 gap-2">
              {POMODORO_PRESETS.map((preset) => {
                const isSelected = configsEqual(form, preset.config)
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setForm({ ...preset.config })}
                    className={
                      isSelected
                        ? 'rounded-lg border border-primary/50 bg-primary/15 px-2.5 py-1.5 text-left text-[11px] font-semibold text-primary'
                        : 'rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1.5 text-left text-[11px] text-on-surface-variant transition-colors hover:border-primary/40 hover:text-on-surface'
                    }
                  >
                    <div className="truncate">{t.presetNames[preset.id]}</div>
                    <div className="mt-0.5 font-mono text-[10px] opacity-80">
                      {preset.config.focusMinutes}/{preset.config.shortBreakMinutes}/
                      {preset.config.longBreakMinutes}m
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Interactive Sliders & Steppers */}
          <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3">
            <div className="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2">
              {sliders.map((slider) => {
                const value = form[slider.key]
                const spanClass = slider.key === 'dailyGoalMinutes' ? 'sm:col-span-2' : ''
                return (
                  <div key={slider.key} className={`space-y-1 ${spanClass}`}>
                    <div className="flex items-center justify-between gap-2">
                      <label
                        htmlFor={slider.id}
                        className="text-[11px] font-medium text-on-surface-variant"
                      >
                        {slider.label}
                      </label>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label={`${t.decreaseLabel} ${slider.label}`}
                          disabled={value <= slider.min}
                          onClick={() =>
                            updateField(slider.key, value - slider.step, slider.min, slider.max)
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-surface-container-high bg-surface-container text-on-surface-variant hover:text-primary disabled:opacity-40"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-[54px] text-center font-mono text-xs font-semibold text-on-surface">
                          {value} {slider.unit}
                        </span>
                        <button
                          type="button"
                          aria-label={`${t.increaseLabel} ${slider.label}`}
                          disabled={value >= slider.max}
                          onClick={() =>
                            updateField(slider.key, value + slider.step, slider.min, slider.max)
                          }
                          className="flex h-6 w-6 items-center justify-center rounded-md border border-surface-container-high bg-surface-container text-on-surface-variant hover:text-primary disabled:opacity-40"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                    <input
                      id={slider.id}
                      type="range"
                      min={slider.min}
                      max={slider.max}
                      step={slider.step}
                      value={value}
                      onChange={(e) =>
                        updateField(
                          slider.key,
                          Number.parseInt(e.target.value, 10),
                          slider.min,
                          slider.max
                        )
                      }
                      className="h-1.5 w-full cursor-pointer accent-[#c0c1ff]"
                    />
                  </div>
                )
              })}
            </div>
            <p className="mt-2 text-[10px] text-outline">{t.applyHint}</p>
          </div>

          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-lg px-3 py-2 text-xs ${
                feedback.type === 'success'
                  ? 'bg-secondary-container/20 text-secondary'
                  : 'bg-error-container/25 text-error'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              disabled={isSaving || isAlreadyDefault}
              onClick={() => void handleSave({ ...DEFAULT_POMODORO_CONFIG })}
              className="rounded-lg px-2.5 py-1.5 text-xs text-outline transition-colors hover:bg-surface-container hover:text-primary disabled:cursor-not-allowed disabled:opacity-40"
            >
              {t.restoreDefaultsBtn}
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg px-3 py-1.5 text-xs font-medium text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface"
              >
                {t.close}
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSave(form)}
                className="rounded-lg bg-primary-container px-3.5 py-1.5 text-xs font-semibold text-on-primary-container transition-all hover:brightness-110 disabled:opacity-40"
              >
                {isSaving ? t.saving : t.saveBtn}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
