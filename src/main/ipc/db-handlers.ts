import { BrowserWindow, dialog } from 'electron'
import { writeFileSync } from 'node:fs'
import {
  CompleteLessonActivityRequestSchema,
  DeleteSavedPhraseRequestSchema,
  ExportBackupRequestSchema,
  ExportPhrasebookAnkiRequestSchema,
  GetTrackLessonsRequestSchema,
  IPC_CHANNELS,
  ResolvePhonemeErrorRequestSchema,
  ReviewPhrasebookAudioRequestSchema,
  SaveCustomPhraseRequestSchema,
  SaveListeningDiagnosticRequestSchema,
  SavePhrasebookItemRequestSchema,
  SaveSessionRequestSchema,
  UpdatePracticeReviewRequestSchema
} from '../../shared/ipc-contracts'
import {
  exportDatabaseBackup,
  restoreDatabaseBackup
} from '../database/backup'
import {
  completeLessonActivity,
  deleteSavedPhrase,
  getLearningTracksProgress,
  getListeningDiagnostics,
  getPhonemeErrors,
  getPracticeItems,
  getSavedPhrases,
  getStudyStats,
  getTrackLessons,
  resolvePhonemeError,
  reviewPhrasebookAudio,
  saveCustomPracticePhrase,
  saveListeningDiagnostic,
  savePhrasebookItem,
  saveStudySession,
  updatePracticeReview
} from '../database/repository'
import { formatAnkiCsv } from '../services/anki-csv'
import { getAppLanguage } from '../services/settings-store'
import { registerValidatedHandler } from './safe-handle'

export function registerDbHandlers(): void {
  registerValidatedHandler(IPC_CHANNELS.DB_GET_STATS, null, () => getStudyStats())

  registerValidatedHandler(
    IPC_CHANNELS.DB_SAVE_SESSION,
    SaveSessionRequestSchema,
    (input) => saveStudySession(input)
  )

  registerValidatedHandler(IPC_CHANNELS.DB_GET_TRACKS, null, () =>
    getLearningTracksProgress()
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_GET_TRACK_LESSONS,
    GetTrackLessonsRequestSchema,
    (input) => getTrackLessons(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_COMPLETE_LESSON_ACTIVITY,
    CompleteLessonActivityRequestSchema,
    (input) => completeLessonActivity(input)
  )

  registerValidatedHandler(IPC_CHANNELS.DB_GET_PRACTICE_ITEMS, null, () =>
    getPracticeItems()
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_SAVE_CUSTOM_PHRASE,
    SaveCustomPhraseRequestSchema,
    (input) => saveCustomPracticePhrase(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_UPDATE_PRACTICE_REVIEW,
    UpdatePracticeReviewRequestSchema,
    (input) => updatePracticeReview(input)
  )

  registerValidatedHandler(IPC_CHANNELS.DB_GET_PHONEME_ERRORS, null, () =>
    getPhonemeErrors()
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_RESOLVE_PHONEME_ERROR,
    ResolvePhonemeErrorRequestSchema,
    (input) => resolvePhonemeError(input)
  )

  registerValidatedHandler(IPC_CHANNELS.DB_GET_SAVED_PHRASES, null, () =>
    getSavedPhrases()
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_SAVE_PHRASEBOOK_ITEM,
    SavePhrasebookItemRequestSchema,
    (input) => savePhrasebookItem(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_DELETE_SAVED_PHRASE,
    DeleteSavedPhraseRequestSchema,
    (input) => deleteSavedPhrase(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_EXPORT_PHRASEBOOK_ANKI,
    ExportPhrasebookAnkiRequestSchema,
    async (input) => {
      const all = getSavedPhrases()
      const filtered =
        input.tag && input.tag !== 'all'
          ? all.filter((item) => item.tag === input.tag)
          : all

      const isPt = getAppLanguage() === 'pt-BR'
      if (filtered.length === 0) {
        throw new Error(
          isPt
            ? 'Nenhuma expressão disponível para exportar.'
            : 'No saved expressions available to export.'
        )
      }

      const parentWindow =
        BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
      const dateTag = new Date().toISOString().slice(0, 10)
      const saveOptions: Electron.SaveDialogOptions = {
        title: isPt
          ? 'Exportar Phrasebook para Anki (.csv)'
          : 'Export Phrasebook for Anki (.csv)',
        defaultPath: `english-checks-anki-${dateTag}.csv`,
        filters: [{ name: 'Anki CSV', extensions: ['csv'] }]
      }

      const { canceled, filePath } = parentWindow
        ? await dialog.showSaveDialog(parentWindow, saveOptions)
        : await dialog.showSaveDialog(saveOptions)

      if (canceled || !filePath) {
        return { cancelled: true, filePath: null, exportedCount: 0 }
      }

      writeFileSync(filePath, formatAnkiCsv(filtered), 'utf-8')
      return {
        cancelled: false,
        filePath,
        exportedCount: filtered.length
      }
    }
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_REVIEW_PHRASEBOOK_AUDIO,
    ReviewPhrasebookAudioRequestSchema,
    (input) => reviewPhrasebookAudio(input)
  )

  registerValidatedHandler(IPC_CHANNELS.DB_GET_LISTENING_DIAGNOSTICS, null, () =>
    getListeningDiagnostics()
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_SAVE_LISTENING_DIAGNOSTIC,
    SaveListeningDiagnosticRequestSchema,
    (input) => saveListeningDiagnostic(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.DB_EXPORT_BACKUP,
    ExportBackupRequestSchema,
    (input) => exportDatabaseBackup(input.format)
  )

  registerValidatedHandler(IPC_CHANNELS.DB_RESTORE_BACKUP, null, () =>
    restoreDatabaseBackup()
  )
}
