import { BrowserWindow } from 'electron'
import { IPC_CHANNELS, PomodoroConfigSchema } from '../../shared/ipc-contracts'
import {
  getPomodoroState,
  pausePomodoro,
  resetPomodoro,
  startPomodoro,
  updatePomodoroConfig
} from '../services/pomodoro'
import { getSettingsStatus } from '../services/settings-store'
import { registerValidatedHandler } from './safe-handle'

export function registerPomodoroHandlers(): void {
  registerValidatedHandler(IPC_CHANNELS.POMODORO_GET_STATE, null, () =>
    getPomodoroState()
  )
  registerValidatedHandler(IPC_CHANNELS.POMODORO_START, null, () =>
    startPomodoro()
  )
  registerValidatedHandler(IPC_CHANNELS.POMODORO_PAUSE, null, () =>
    pausePomodoro()
  )
  registerValidatedHandler(IPC_CHANNELS.POMODORO_RESET, null, () =>
    resetPomodoro()
  )
  registerValidatedHandler(
    IPC_CHANNELS.POMODORO_UPDATE_CONFIG,
    PomodoroConfigSchema,
    async (input) => {
      const nextState = updatePomodoroConfig(input)
      const status = await getSettingsStatus()
      for (const win of BrowserWindow.getAllWindows()) {
        if (!win.isDestroyed()) {
          win.webContents.send(IPC_CHANNELS.SETTINGS_UPDATED, status)
        }
      }
      return nextState
    }
  )
}
