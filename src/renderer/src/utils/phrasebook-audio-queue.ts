import type { SavedPhrase } from '../../../shared/ipc-contracts.ts'

export function isPhraseAudioDue(
  phrase: Pick<SavedPhrase, 'nextReviewAt' | 'fsrsState'>,
  nowMs: number = Date.now()
): boolean {
  if (!phrase.nextReviewAt || phrase.fsrsState === 'new') {
    return true
  }
  const dueMs = Date.parse(phrase.nextReviewAt)
  return !Number.isFinite(dueMs) || dueMs <= nowMs
}

export function countDueAudioFlashcards(
  phrases: readonly SavedPhrase[],
  nowMs: number = Date.now()
): number {
  let count = 0
  for (const phrase of phrases) {
    if (isPhraseAudioDue(phrase, nowMs)) {
      count += 1
    }
  }
  return count
}

/**
 * Orders Phrasebook cards for an audio-first FSRS session:
 * 1. Overdue scheduled cards (oldest due first)
 * 2. Never-reviewed ("new") cards (most recently saved first, e.g. from Dictation/Listening)
 * 3. Optional future cards (earliest nextReviewAt first) when `includeUpcoming` is true.
 */
export function buildAudioFlashcardQueue(
  phrases: readonly SavedPhrase[],
  options?: { nowMs?: number; includeUpcoming?: boolean }
): SavedPhrase[] {
  const nowMs = options?.nowMs ?? Date.now()
  const includeUpcoming = options?.includeUpcoming ?? false

  const overdue: SavedPhrase[] = []
  const fresh: SavedPhrase[] = []
  const upcoming: SavedPhrase[] = []

  for (const item of phrases) {
    if (!item.nextReviewAt || item.fsrsState === 'new') {
      fresh.push(item)
      continue
    }
    const dueMs = Date.parse(item.nextReviewAt)
    if (!Number.isFinite(dueMs) || dueMs <= nowMs) {
      overdue.push(item)
    } else if (includeUpcoming) {
      upcoming.push(item)
    }
  }

  overdue.sort((a, b) => Date.parse(a.nextReviewAt ?? '') - Date.parse(b.nextReviewAt ?? ''))
  fresh.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id - a.id)
  upcoming.sort((a, b) => Date.parse(a.nextReviewAt ?? '') - Date.parse(b.nextReviewAt ?? ''))

  return [...overdue, ...fresh, ...upcoming]
}
