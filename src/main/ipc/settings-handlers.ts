import { BrowserWindow } from 'electron'
import {
  IPC_CHANNELS,
  SaveAiSettingsRequestSchema,
  SaveApiKeyRequestSchema,
  SaveLanguageRequestSchema,
  type SettingsStatus
} from '../../shared/ipc-contracts'
import { listAvailableGeminiModels } from '../services/ai-evaluator'
import {
  clearGeminiApiKey,
  getSettingsStatus,
  saveAiSettings,
  saveAppLanguage,
  saveGeminiApiKey
} from '../services/settings-store'
import { refreshTray } from '../tray'
import { registerValidatedHandler } from './safe-handle'

function broadcastSettingsUpdated(status: SettingsStatus): SettingsStatus {
  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC_CHANNELS.SETTINGS_UPDATED, status)
    }
  }
  refreshTray()
  return status
}

export function registerSettingsHandlers(): void {
  registerValidatedHandler(IPC_CHANNELS.SETTINGS_GET_STATUS, null, () =>
    getSettingsStatus()
  )

  registerValidatedHandler(
    IPC_CHANNELS.SETTINGS_SAVE_API_KEY,
    SaveApiKeyRequestSchema,
    async (input) => broadcastSettingsUpdated(await saveGeminiApiKey(input.apiKey))
  )

  registerValidatedHandler(IPC_CHANNELS.SETTINGS_CLEAR_API_KEY, null, async () =>
    broadcastSettingsUpdated(await clearGeminiApiKey())
  )

  registerValidatedHandler(
    IPC_CHANNELS.SETTINGS_SAVE_LANGUAGE,
    SaveLanguageRequestSchema,
    async (input) => broadcastSettingsUpdated(await saveAppLanguage(input.language))
  )

  registerValidatedHandler(
    IPC_CHANNELS.SETTINGS_SAVE_AI_SETTINGS,
    SaveAiSettingsRequestSchema,
    async (input) => broadcastSettingsUpdated(await saveAiSettings(input))
  )

  registerValidatedHandler(IPC_CHANNELS.SETTINGS_LIST_GEMINI_MODELS, null, () =>
    listAvailableGeminiModels()
  )
}
