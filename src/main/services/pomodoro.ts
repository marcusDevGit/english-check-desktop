import { BrowserWindow, Notification } from 'electron'
import {
  IPC_CHANNELS,
  type PomodoroConfig,
  type PomodoroMode,
  type PomodoroState
} from '../../shared/ipc-contracts'
import { saveStudySession } from '../database/repository'
import {
  advancePomodoroPhase,
  applyPomodoroConfigToState,
  computeRemainingSecondsFromDeadline,
  createInitialPomodoroState,
  getModeDurationSeconds
} from './pomodoro-logic'
import {
  getAppLanguage,
  getPomodoroConfig,
  savePomodoroConfig
} from './settings-store'

type StateListener = (state: PomodoroState) => void

let state: PomodoroState | null = null
let timerId: NodeJS.Timeout | null = null
let phaseDeadlineMs: number | null = null
let onWindowFocusRequested: (() => void) | null = null
const stateListeners = new Set<StateListener>()

function ensureState(): PomodoroState {
  if (!state) {
    state = createInitialPomodoroState(getPomodoroConfig())
  }
  return state
}

export function formatPomodoroTime(totalSeconds: number): string {
  const safeSeconds = Math.max(0, Math.floor(totalSeconds))
  const minutes = Math.floor(safeSeconds / 60)
  const seconds = safeSeconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

export function setPomodoroWindowFocusHandler(handler: () => void): void {
  onWindowFocusRequested = handler
}

export function subscribePomodoroState(listener: StateListener): () => void {
  stateListeners.add(listener)
  return () => {
    stateListeners.delete(listener)
  }
}

export function getPomodoroState(): PomodoroState {
  const current = ensureState()
  return {
    ...current,
    config: { ...current.config }
  }
}

function clearPomodoroInterval(): void {
  if (timerId !== null) {
    clearInterval(timerId)
    timerId = null
  }
  phaseDeadlineMs = null
}

function emitState(): PomodoroState {
  const snapshot = getPomodoroState()

  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC_CHANNELS.POMODORO_TICK, snapshot)
    }
  }

  for (const listener of stateListeners) {
    listener(snapshot)
  }

  return snapshot
}

function showPhaseNotification(
  completedMode: PomodoroMode,
  nextState: PomodoroState
): void {
  if (!Notification.isSupported()) {
    return
  }

  const language = getAppLanguage()
  const isPt = language === 'pt-BR'
  const { config } = nextState

  const title =
    completedMode === 'focus'
      ? isPt
        ? 'Bloco de foco concluído!'
        : 'Focus block completed!'
      : isPt
        ? 'Pausa finalizada!'
        : 'Break finished!'

  let body: string
  if (completedMode === 'focus') {
    const nextBreakMinutes =
      nextState.mode === 'long_break'
        ? config.longBreakMinutes
        : config.shortBreakMinutes
    const breakLabelPt =
      nextState.mode === 'long_break' ? 'pausa longa' : 'pausa curta'
    const breakLabelEn =
      nextState.mode === 'long_break' ? 'long break' : 'short break'

    body = isPt
      ? `${config.focusMinutes} minutos registrados no histórico. Hora de uma ${breakLabelPt} de ${nextBreakMinutes} minutos.`
      : `${config.focusMinutes} minutes saved to your study history. Time for a ${nextBreakMinutes}-minute ${breakLabelEn}.`
  } else {
    body = isPt
      ? `Pronto para iniciar o próximo bloco de ${config.focusMinutes} minutos no English Checks.`
      : `Ready to start your next ${config.focusMinutes}-minute focus block in English Checks.`
  }

  const notification = new Notification({ title, body })
  notification.on('click', () => {
    onWindowFocusRequested?.()
  })
  notification.show()
}

function handlePhaseComplete(): void {
  clearPomodoroInterval()
  const current = ensureState()
  const { nextState, completedMode, completedDurationSeconds } =
    advancePomodoroPhase(current)

  if (completedMode === 'focus') {
    try {
      saveStudySession({
        type: 'pomodoro',
        durationSeconds: completedDurationSeconds,
        score: null
      })
    } catch (error) {
      console.error('Failed to persist completed Pomodoro session:', error)
    }
  }

  state = nextState
  showPhaseNotification(completedMode, nextState)
  emitState()
}

export function startPomodoro(): PomodoroState {
  const current = ensureState()
  if (current.status === 'running') {
    return getPomodoroState()
  }

  if (current.remainingSeconds <= 0) {
    const duration = getModeDurationSeconds(current.mode, current.config)
    state = {
      ...current,
      remainingSeconds: duration,
      totalSeconds: duration,
      status: 'running'
    }
  } else {
    state = {
      ...current,
      status: 'running'
    }
  }

  clearPomodoroInterval()
  phaseDeadlineMs = Date.now() + state.remainingSeconds * 1000
  timerId = setInterval(() => {
    const active = ensureState()
    if (active.status !== 'running') {
      return
    }

    const nextRemaining =
      phaseDeadlineMs !== null
        ? computeRemainingSecondsFromDeadline(phaseDeadlineMs, Date.now())
        : Math.max(0, active.remainingSeconds - 1)
    if (nextRemaining === 0) {
      handlePhaseComplete()
      return
    }

    if (nextRemaining === active.remainingSeconds) {
      return
    }

    state = {
      ...active,
      remainingSeconds: nextRemaining
    }
    emitState()
  }, 500)

  return emitState()
}

export function pausePomodoro(): PomodoroState {
  const activeDeadline = phaseDeadlineMs
  clearPomodoroInterval()
  const current = ensureState()
  if (current.status !== 'running') {
    return getPomodoroState()
  }

  const remainingSeconds =
    activeDeadline !== null
      ? computeRemainingSecondsFromDeadline(activeDeadline, Date.now())
      : current.remainingSeconds

  state = {
    ...current,
    remainingSeconds,
    status: 'paused'
  }
  return emitState()
}

export function resetPomodoro(): PomodoroState {
  clearPomodoroInterval()
  const current = ensureState()
  state = createInitialPomodoroState(current.config)
  return emitState()
}

export function updatePomodoroConfig(nextConfig: PomodoroConfig): PomodoroState {
  savePomodoroConfig(nextConfig)
  const current = ensureState()
  state = applyPomodoroConfigToState(current, nextConfig)
  return emitState()
}

export function cleanupPomodoro(): void {
  clearPomodoroInterval()
  stateListeners.clear()
  onWindowFocusRequested = null
}
