import { app } from 'electron'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import {
  closeDatabase,
  getDb,
  getSqliteInstance,
  openDatabaseConnection,
  type AppDatabase
} from './connection'

export { closeDatabase, getDb, getSqliteInstance, openDatabaseConnection }
export type { AppDatabase }

function resolveMigrationsFolder(): string {
  if (app.isPackaged) {
    return join(process.resourcesPath, 'migrations')
  }
  return join(app.getAppPath(), 'src/main/database/migrations')
}

export function getDatabaseFilePath(): string {
  const userDataDir = app.getPath('userData')
  mkdirSync(userDataDir, { recursive: true })
  return join(userDataDir, 'english-checks.db')
}

/**
 * Opens SQLite in Electron userData, enables WAL mode, and runs bundled Drizzle migrations.
 */
export function initDatabase(): AppDatabase {
  return openDatabaseConnection(getDatabaseFilePath(), resolveMigrationsFolder())
}
