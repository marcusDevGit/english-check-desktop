import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { IPC_CHANNELS } from '../shared/ipc-channels'
import type {
  EnglishChecksApi,
  PomodoroState,
  SettingsStatus,
  UpdateStatus
} from '../shared/ipc-contracts'

const englishChecksApi: EnglishChecksApi = {
  analyzePronunciation: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AUDIO_ANALYZE_PRONUNCIATION, payload),

  checkGrammar: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.WRITING_CHECK_GRAMMAR, payload),

  evaluateRecall: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_EVALUATE_RECALL, payload),

  evaluateOpenQa: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_EVALUATE_OPEN_QA, payload),

  evaluateRoleplayTurn: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_ROLEPLAY_TURN, payload),

  summarizeRoleplay: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_SUMMARIZE_ROLEPLAY, payload),

  generateGuidedListening: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_GENERATE_GUIDED_LISTENING, payload),

  importGuidedListeningAudio: (payload) =>
    ipcRenderer.invoke(
      IPC_CHANNELS.AI_IMPORT_GUIDED_LISTENING_AUDIO,
      payload ?? { level: 'B1' }
    ),

  generateListeningDiagnostic: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_GENERATE_LISTENING_DIAGNOSTIC, payload),

  generateCustomTrack: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_GENERATE_CUSTOM_TRACK, payload),

  generateCustomDrills: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_GENERATE_DRILLS, payload ?? { count: 3 }),

  preparePhrase: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_PREPARE_PHRASE, payload),

  prepareWord: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_PREPARE_WORD, payload),

  explainDictation: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.AI_EXPLAIN_DICTATION, payload),

  getStats: () => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_STATS),

  saveSession: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_SAVE_SESSION, payload),

  getTracks: () => ipcRenderer.invoke(IPC_CHANNELS.DB_GET_TRACKS),

  getTrackLessons: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_TRACK_LESSONS, payload),

  completeLessonActivity: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_COMPLETE_LESSON_ACTIVITY, payload),

  getPracticeItems: () =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_PRACTICE_ITEMS),

  saveCustomPhrase: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_SAVE_CUSTOM_PHRASE, payload),

  updatePracticeReview: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_UPDATE_PRACTICE_REVIEW, payload),

  getPhonemeErrors: () =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_PHONEME_ERRORS),

  resolvePhonemeError: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_RESOLVE_PHONEME_ERROR, payload),

  getSavedPhrases: () =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_SAVED_PHRASES),

  savePhrasebookItem: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_SAVE_PHRASEBOOK_ITEM, payload),

  deleteSavedPhrase: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_DELETE_SAVED_PHRASE, payload),

  exportPhrasebookAnki: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_EXPORT_PHRASEBOOK_ANKI, payload ?? {}),

  reviewPhrasebookAudio: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_REVIEW_PHRASEBOOK_AUDIO, payload),

  getListeningDiagnostics: () =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_GET_LISTENING_DIAGNOSTICS),

  saveListeningDiagnostic: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_SAVE_LISTENING_DIAGNOSTIC, payload),

  exportDatabaseBackup: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_EXPORT_BACKUP, payload),

  restoreDatabaseBackup: () =>
    ipcRenderer.invoke(IPC_CHANNELS.DB_RESTORE_BACKUP),

  toggleQuickCheck: () =>
    ipcRenderer.invoke(IPC_CHANNELS.WINDOW_TOGGLE_QUICK_CHECK),

  hideQuickCheck: () =>
    ipcRenderer.invoke(IPC_CHANNELS.WINDOW_HIDE_QUICK_CHECK),

  minimizeWindow: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_MINIMIZE),

  toggleMaximizeWindow: () =>
    ipcRenderer.invoke(IPC_CHANNELS.WINDOW_TOGGLE_MAXIMIZE),

  closeWindow: () => ipcRenderer.invoke(IPC_CHANNELS.WINDOW_CLOSE),

  isWindowMaximized: () =>
    ipcRenderer.invoke(IPC_CHANNELS.WINDOW_IS_MAXIMIZED),

  getPomodoroState: () =>
    ipcRenderer.invoke(IPC_CHANNELS.POMODORO_GET_STATE),

  startPomodoro: () => ipcRenderer.invoke(IPC_CHANNELS.POMODORO_START),

  pausePomodoro: () => ipcRenderer.invoke(IPC_CHANNELS.POMODORO_PAUSE),

  resetPomodoro: () => ipcRenderer.invoke(IPC_CHANNELS.POMODORO_RESET),

  updatePomodoroConfig: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.POMODORO_UPDATE_CONFIG, payload),

  onPomodoroTick: (callback) => {
    const listener = (_event: IpcRendererEvent, state: PomodoroState): void => {
      callback(state)
    }
    ipcRenderer.on(IPC_CHANNELS.POMODORO_TICK, listener)
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.POMODORO_TICK, listener)
    }
  },

  getSettingsStatus: () =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_GET_STATUS),

  saveApiKey: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SAVE_API_KEY, payload),

  clearApiKey: () => ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_CLEAR_API_KEY),

  saveLanguage: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SAVE_LANGUAGE, payload),

  saveAiSettings: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_SAVE_AI_SETTINGS, payload),

  listGeminiModels: () =>
    ipcRenderer.invoke(IPC_CHANNELS.SETTINGS_LIST_GEMINI_MODELS),

  onSettingsUpdated: (callback) => {
    const listener = (_event: IpcRendererEvent, status: SettingsStatus): void => {
      callback(status)
    }
    ipcRenderer.on(IPC_CHANNELS.SETTINGS_UPDATED, listener)
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.SETTINGS_UPDATED, listener)
    }
  },

  getOfflineAudio: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.TTS_GET_OFFLINE_AUDIO, payload),

  hasUkSeedAudio: (payload) =>
    ipcRenderer.invoke(IPC_CHANNELS.TTS_HAS_SEED_UK, payload),

  getTtsCacheStats: () =>
    ipcRenderer.invoke(IPC_CHANNELS.TTS_GET_CACHE_STATS),

  clearTtsCache: () =>
    ipcRenderer.invoke(IPC_CHANNELS.TTS_CLEAR_CACHE),

  getUpdateStatus: () =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_GET_STATUS),

  checkForUpdates: () =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_CHECK),

  downloadUpdate: () =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_DOWNLOAD),

  installUpdateAndRestart: () =>
    ipcRenderer.invoke(IPC_CHANNELS.UPDATE_INSTALL),

  onUpdateStatusChanged: (callback) => {
    const listener = (_event: IpcRendererEvent, status: UpdateStatus): void => {
      callback(status)
    }
    ipcRenderer.on(IPC_CHANNELS.UPDATE_STATUS_CHANGED, listener)
    return () => {
      ipcRenderer.removeListener(IPC_CHANNELS.UPDATE_STATUS_CHANGED, listener)
    }
  }
}

contextBridge.exposeInMainWorld('englishChecks', englishChecksApi)
