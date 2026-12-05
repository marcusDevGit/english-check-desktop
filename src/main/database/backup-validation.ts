import Database from 'better-sqlite3'

export const REQUIRED_SQLITE_TABLES = [
  'study_sessions',
  'learning_tracks',
  'lessons',
  'lesson_activities',
  'lesson_activity_attempts',
  'practice_items',
  'phoneme_errors'
] as const

/**
 * Validates physical integrity, required application tables, and foreign key
 * consistency on a candidate SQLite backup file without modifying it.
 */
export function validateSqliteBackupFile(candidatePath: string, isPt: boolean): void {
  const candidate = new Database(candidatePath, { readonly: true, fileMustExist: true })
  try {
    const integrity = candidate.pragma('quick_check', { simple: true })
    if (integrity !== 'ok') {
      throw new Error(
        isPt
          ? 'O arquivo SQLite selecionado falhou na verificação de integridade.'
          : 'Selected SQLite file failed the integrity check.'
      )
    }

    const tableRows = candidate
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all() as Array<{ name: string }>
    const existingTables = new Set(tableRows.map((row) => row.name))

    const missing = REQUIRED_SQLITE_TABLES.filter((table) => !existingTables.has(table))
    if (missing.length > 0) {
      throw new Error(
        isPt
          ? `Arquivo SQLite incompatível (tabelas ausentes: ${missing.join(', ')}).`
          : `Incompatible SQLite backup (missing tables: ${missing.join(', ')}).`
      )
    }

    const fkViolations = candidate.pragma('foreign_key_check') as unknown[]
    if (Array.isArray(fkViolations) && fkViolations.length > 0) {
      throw new Error(
        isPt
          ? 'O arquivo SQLite selecionado contém referências inválidas (foreign key check falhou).'
          : 'Selected SQLite backup contains invalid foreign key references.'
      )
    }
  } finally {
    candidate.close()
  }
}

/**
 * Produces a self-contained SQLite copy via the official SQLite Online Backup API
 * so any companion WAL state on the source file is materialized consistently.
 */
export async function stageSqliteBackupSnapshot(
  candidatePath: string,
  stagedPath: string
): Promise<void> {
  const candidate = new Database(candidatePath, { readonly: true, fileMustExist: true })
  try {
    await candidate.backup(stagedPath)
  } finally {
    candidate.close()
  }
}
