import Database from 'better-sqlite3'
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3'
import { migrate } from 'drizzle-orm/better-sqlite3/migrator'
import { mkdirSync } from 'node:fs'
import { dirname } from 'node:path'
import * as schema from './schema'

export type AppDatabase = BetterSQLite3Database<typeof schema>

let sqliteInstance: Database.Database | null = null
let dbInstance: AppDatabase | null = null

/**
 * Opens a SQLite connection at `dbPath` (including `:memory:`), enables pragmas,
 * and runs Drizzle SQL migrations from `migrationsFolder`.
 */
export function openDatabaseConnection(
  dbPath: string,
  migrationsFolder: string
): AppDatabase {
  if (dbInstance) {
    return dbInstance
  }

  if (dbPath !== ':memory:') {
    mkdirSync(dirname(dbPath), { recursive: true })
  }

  const sqlite = new Database(dbPath)
  sqlite.pragma('journal_mode = WAL')
  sqlite.pragma('foreign_keys = ON')

  const db = drizzle(sqlite, { schema })
  migrate(db, { migrationsFolder })

  sqliteInstance = sqlite
  dbInstance = db
  return db
}

export function getDb(): AppDatabase {
  if (!dbInstance) {
    throw new Error('Database has not been initialized yet.')
  }
  return dbInstance
}

export function getSqliteInstance(): Database.Database {
  if (!sqliteInstance) {
    throw new Error('SQLite connection has not been initialized yet.')
  }
  return sqliteInstance
}

export function closeDatabase(): void {
  if (sqliteInstance) {
    sqliteInstance.close()
    sqliteInstance = null
    dbInstance = null
  }
}
