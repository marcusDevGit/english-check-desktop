import { sql } from 'drizzle-orm'
import { BrowserWindow, dialog } from 'electron'
import { copyFileSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { extname } from 'node:path'
import {
  DatabaseBackupPayloadSchema,
  type BackupActionResult,
  type BackupFormat,
  type DatabaseBackupPayload
} from '../../shared/ipc-contracts'
import { getAppLanguage } from '../services/settings-store'
import {
  stageSqliteBackupSnapshot,
  validateSqliteBackupFile
} from './backup-validation'
import {
  closeDatabase,
  getDatabaseFilePath,
  getDb,
  getSqliteInstance,
  initDatabase
} from './index'
import {
  learningTracks,
  lessonActivities,
  lessonActivityAttempts,
  lessons,
  listeningDiagnostics,
  phonemeErrors,
  practiceItems,
  savedPhrases,
  studySessions
} from './schema'
import { seedPracticeItems } from './seed'

const MAX_JSON_BACKUP_BYTES = 50 * 1024 * 1024

function getFocusedOrFirstWindow(): BrowserWindow | undefined {
  return BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
}

function formatDateTag(date: Date): string {
  return date.toISOString().slice(0, 10)
}

function countBackupRows(payload: DatabaseBackupPayload): number {
  const { tables } = payload
  return (
    tables.studySessions.length +
    tables.learningTracks.length +
    tables.lessons.length +
    tables.lessonActivities.length +
    tables.lessonActivityAttempts.length +
    tables.practiceItems.length +
    tables.phonemeErrors.length +
    tables.savedPhrases.length +
    tables.listeningDiagnostics.length
  )
}

function buildJsonBackupPayload(): DatabaseBackupPayload {
  const db = getDb()
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    tables: {
      studySessions: db.select().from(studySessions).all(),
      learningTracks: db.select().from(learningTracks).all(),
      lessons: db.select().from(lessons).all(),
      lessonActivities: db.select().from(lessonActivities).all(),
      lessonActivityAttempts: db.select().from(lessonActivityAttempts).all(),
      practiceItems: db.select().from(practiceItems).all(),
      phonemeErrors: db.select().from(phonemeErrors).all(),
      savedPhrases: db.select().from(savedPhrases).all(),
      listeningDiagnostics: db.select().from(listeningDiagnostics).all()
    }
  }
}

function removeWalSidecarFiles(dbPath: string): void {
  rmSync(`${dbPath}-wal`, { force: true })
  rmSync(`${dbPath}-shm`, { force: true })
}

function resetSqliteSequencesIfPresent(
  tx: Pick<ReturnType<typeof getDb>, 'all' | 'run'>
): void {
  const seqTable = tx.all<{ name: string }>(
    sql`SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'sqlite_sequence'`
  )
  if (seqTable.length > 0) {
    tx.run(sql`DELETE FROM sqlite_sequence`)
  }
}

function applyJsonBackup(payload: DatabaseBackupPayload): void {
  const db = getDb()

  db.transaction((tx) => {
    tx.delete(lessonActivityAttempts).run()
    tx.delete(lessonActivities).run()
    tx.delete(lessons).run()
    tx.delete(practiceItems).run()
    tx.delete(learningTracks).run()
    tx.delete(studySessions).run()
    tx.delete(phonemeErrors).run()
    tx.delete(savedPhrases).run()
    tx.delete(listeningDiagnostics).run()
    resetSqliteSequencesIfPresent(tx)

    if (payload.tables.learningTracks.length > 0) {
      tx.insert(learningTracks).values(payload.tables.learningTracks).run()
    }
    if (payload.tables.lessons.length > 0) {
      tx.insert(lessons).values(payload.tables.lessons).run()
    }
    if (payload.tables.lessonActivities.length > 0) {
      tx.insert(lessonActivities).values(payload.tables.lessonActivities).run()
    }
    if (payload.tables.lessonActivityAttempts.length > 0) {
      tx.insert(lessonActivityAttempts).values(payload.tables.lessonActivityAttempts).run()
    }
    if (payload.tables.practiceItems.length > 0) {
      tx.insert(practiceItems).values(payload.tables.practiceItems).run()
    }
    if (payload.tables.studySessions.length > 0) {
      tx.insert(studySessions).values(payload.tables.studySessions).run()
    }
    if (payload.tables.phonemeErrors.length > 0) {
      tx.insert(phonemeErrors).values(payload.tables.phonemeErrors).run()
    }
    if (payload.tables.savedPhrases.length > 0) {
      tx.insert(savedPhrases).values(payload.tables.savedPhrases).run()
    }
    if (payload.tables.listeningDiagnostics.length > 0) {
      tx.insert(listeningDiagnostics).values(payload.tables.listeningDiagnostics).run()
    }
  })

  seedPracticeItems()
}

async function restoreFromSqliteFile(
  candidatePath: string,
  isPt: boolean
): Promise<number> {
  validateSqliteBackupFile(candidatePath, isPt)

  const dbPath = getDatabaseFilePath()
  const stagedPath = `${dbPath}.staged-restore.db`
  const rollbackPath = `${dbPath}.pre-restore.bak`
  let dbClosed = false

  try {
    await stageSqliteBackupSnapshot(candidatePath, stagedPath)
    validateSqliteBackupFile(stagedPath, isPt)
    await getSqliteInstance().backup(rollbackPath)

    closeDatabase()
    dbClosed = true
    removeWalSidecarFiles(dbPath)
    copyFileSync(stagedPath, dbPath)
    initDatabase()
    dbClosed = false
    seedPracticeItems()
    return countBackupRows(buildJsonBackupPayload())
  } catch (error) {
    if (dbClosed) {
      closeDatabase()
      removeWalSidecarFiles(dbPath)
      copyFileSync(rollbackPath, dbPath)
      initDatabase()
    }
    throw error
  } finally {
    rmSync(stagedPath, { force: true })
    rmSync(rollbackPath, { force: true })
  }
}

function restoreFromJsonFile(candidatePath: string, isPt: boolean): number {
  const stats = statSync(candidatePath)
  if (stats.size > MAX_JSON_BACKUP_BYTES) {
    throw new Error(
      isPt
        ? 'O arquivo JSON de backup excede o limite de 50 MB.'
        : 'Backup JSON file exceeds the 50 MB limit.'
    )
  }

  let parsedRaw: unknown
  try {
    parsedRaw = JSON.parse(readFileSync(candidatePath, 'utf-8'))
  } catch {
    throw new Error(
      isPt ? 'O arquivo JSON selecionado está inválido.' : 'Selected JSON file is invalid.'
    )
  }

  const parsed = DatabaseBackupPayloadSchema.safeParse(parsedRaw)
  if (!parsed.success) {
    throw new Error(
      isPt
        ? 'Estrutura de backup JSON incompatível com este aplicativo.'
        : 'Backup JSON structure is incompatible with this application.'
    )
  }

  applyJsonBackup(parsed.data)
  return countBackupRows(parsed.data)
}

export async function exportDatabaseBackup(
  format: BackupFormat
): Promise<BackupActionResult> {
  const isPt = getAppLanguage() === 'pt-BR'
  const parentWindow = getFocusedOrFirstWindow()
  const extension = format === 'db' ? 'db' : 'json'
  const dateTag = formatDateTag(new Date())

  const saveDialogOptions: Electron.SaveDialogOptions = {
    title: isPt ? 'Exportar Backup do Banco de Estudos' : 'Export Study Database Backup',
    defaultPath: `english-checks-backup-${dateTag}.${extension}`,
    filters:
      format === 'db'
        ? [{ name: 'SQLite Database', extensions: ['db'] }]
        : [{ name: 'JSON Backup', extensions: ['json'] }]
  }

  const { canceled, filePath } = parentWindow
    ? await dialog.showSaveDialog(parentWindow, saveDialogOptions)
    : await dialog.showSaveDialog(saveDialogOptions)

  if (canceled || !filePath) {
    return { cancelled: true, format: null, filePath: null, recordCount: 0 }
  }

  const payload = buildJsonBackupPayload()
  const recordCount = countBackupRows(payload)

  if (format === 'db') {
    await getSqliteInstance().backup(filePath)
  } else {
    writeFileSync(filePath, JSON.stringify(payload, null, 2), 'utf-8')
  }

  return {
    cancelled: false,
    format,
    filePath,
    recordCount
  }
}

export async function restoreDatabaseBackup(): Promise<BackupActionResult> {
  const isPt = getAppLanguage() === 'pt-BR'
  const parentWindow = getFocusedOrFirstWindow()

  const openDialogOptions: Electron.OpenDialogOptions = {
    title: isPt ? 'Restaurar Backup (.db ou .json)' : 'Restore Backup (.db or .json)',
    properties: ['openFile'],
    filters: [
      {
        name: isPt ? 'Backups English Checks (.db, .json)' : 'English Checks Backups (.db, .json)',
        extensions: ['db', 'sqlite', 'json']
      }
    ]
  }

  const { canceled, filePaths } = parentWindow
    ? await dialog.showOpenDialog(parentWindow, openDialogOptions)
    : await dialog.showOpenDialog(openDialogOptions)

  if (canceled || filePaths.length === 0) {
    return { cancelled: true, format: null, filePath: null, recordCount: 0 }
  }

  const selectedPath = filePaths[0]!
  const ext = extname(selectedPath).toLowerCase()
  const format: BackupFormat = ext === '.json' ? 'json' : 'db'

  const recordCount =
    format === 'json'
      ? restoreFromJsonFile(selectedPath, isPt)
      : await restoreFromSqliteFile(selectedPath, isPt)

  return {
    cancelled: false,
    format,
    filePath: selectedPath,
    recordCount
  }
}
