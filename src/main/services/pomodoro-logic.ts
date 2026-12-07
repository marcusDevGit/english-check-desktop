import type {
  PomodoroConfig,
  PomodoroMode,
  PomodoroState
} from '../../shared/ipc-contracts.ts'

export function getModeDurationSeconds(
  mode: PomodoroMode,
  config: PomodoroConfig
): number {
  switch (mode) {
    case 'focus':
      return config.focusMinutes * 60
    case 'short_break':
      return config.shortBreakMinutes * 60
    case 'long_break':
      return config.longBreakMinutes * 60
  }
}

export function createInitialPomodoroState(config: PomodoroConfig): PomodoroState {
  const duration = getModeDurationSeconds('focus', config)
  return {
    mode: 'focus',
    status: 'idle',
    remainingSeconds: duration,
    totalSeconds: duration,
    completedFocusCycles: 0,
    config: { ...config }
  }
}

export function advancePomodoroPhase(currentState: PomodoroState): {
  nextState: PomodoroState
  completedMode: PomodoroMode
  completedDurationSeconds: number
} {
  const { config } = currentState
  const completedMode = currentState.mode
  const completedDurationSeconds = currentState.totalSeconds

  if (completedMode === 'focus') {
    const nextCycles = currentState.completedFocusCycles + 1
    const nextMode: PomodoroMode =
      nextCycles >= config.cyclesUntilLongBreak ? 'long_break' : 'short_break'
    const nextDuration = getModeDurationSeconds(nextMode, config)

    return {
      completedMode,
      completedDurationSeconds,
      nextState: {
        mode: nextMode,
        status: 'idle',
        remainingSeconds: nextDuration,
        totalSeconds: nextDuration,
        completedFocusCycles: nextCycles,
        config: { ...config }
      }
    }
  }

  const nextCycles =
    completedMode === 'long_break' ? 0 : currentState.completedFocusCycles
  const nextFocusDuration = getModeDurationSeconds('focus', config)

  return {
    completedMode,
    completedDurationSeconds,
    nextState: {
      mode: 'focus',
      status: 'idle',
      remainingSeconds: nextFocusDuration,
      totalSeconds: nextFocusDuration,
      completedFocusCycles: nextCycles,
      config: { ...config }
    }
  }
}

export function computeRemainingSecondsFromDeadline(
  deadlineMs: number,
  nowMs: number
): number {
  return Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000))
}

export function applyPomodoroConfigToState(
  currentState: PomodoroState,
  nextConfig: PomodoroConfig
): PomodoroState {
  const normalizedConfig = { ...nextConfig }
  const cappedCycles =
    currentState.mode === 'focus' &&
    currentState.completedFocusCycles >= normalizedConfig.cyclesUntilLongBreak
      ? 0
      : currentState.completedFocusCycles

  if (currentState.status === 'idle') {
    const nextDuration = getModeDurationSeconds(currentState.mode, normalizedConfig)
    return {
      ...currentState,
      remainingSeconds: nextDuration,
      totalSeconds: nextDuration,
      completedFocusCycles: cappedCycles,
      config: normalizedConfig
    }
  }

  return {
    ...currentState,
    completedFocusCycles: cappedCycles,
    config: normalizedConfig
  }
}
