import type { UpdateStatus } from '../../shared/ipc-contracts.ts'

export function createInitialUpdateStatus(
  currentVersion: string,
  isPackaged: boolean
): UpdateStatus {
  return {
    state: isPackaged ? 'idle' : 'unsupported-dev',
    currentVersion,
    availableVersion: null,
    releaseNotes: null,
    downloadPercent: null,
    errorMessage: null,
    checkedAt: null
  }
}

function parseSemverCore(version: string): [number, number, number] | null {
  const cleaned = version.trim().replace(/^v/i, '').split(/[-+]/)[0] ?? ''
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(cleaned)
  if (!match) return null
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

/**
 * Returns true if candidate version (with or without leading "v") is strictly newer than current.
 */
export function isNewerSemverVersion(candidate: string, current: string): boolean {
  const parsedCandidate = parseSemverCore(candidate)
  const parsedCurrent = parseSemverCore(current)
  if (!parsedCandidate || !parsedCurrent) return false

  for (let i = 0; i < 3; i++) {
    if (parsedCandidate[i]! > parsedCurrent[i]!) return true
    if (parsedCandidate[i]! < parsedCurrent[i]!) return false
  }
  return false
}

function stripHtmlTags(input: string): string {
  return input
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * Normalizes string or electron-updater structured release notes into concise plain text.
 */
export function normalizeReleaseNotes(rawNotes: unknown): string | null {
  if (typeof rawNotes === 'string') {
    const cleaned = stripHtmlTags(rawNotes)
    return cleaned.length > 0 ? cleaned.slice(0, 1200) : null
  }

  if (Array.isArray(rawNotes)) {
    const parts = rawNotes
      .map((entry) => {
        if (!entry || typeof entry !== 'object') return ''
        const note = 'note' in entry && typeof entry.note === 'string' ? stripHtmlTags(entry.note) : ''
        const version =
          'version' in entry && typeof entry.version === 'string' ? entry.version.trim() : ''
        if (!note) return ''
        return version ? `v${version}: ${note}` : note
      })
      .filter(Boolean)

    if (parts.length === 0) return null
    return parts.join('\n\n').slice(0, 1200)
  }

  return null
}

/**
 * Produces a concise single-line updater error message without verbose stack traces.
 */
export function formatUpdaterErrorMessage(error: unknown): string {
  const raw =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unknown update error'

  const firstLine = raw
    .split(/\r?\n/)[0]
    ?.replace(/\s+/g, ' ')
    .trim()

  if (!firstLine) return 'Unknown update error'
  return firstLine.slice(0, 220)
}
