import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { SavedPhrase } from '../src/shared/ipc-contracts.ts'
import {
  buildAudioFlashcardQueue,
  countDueAudioFlashcards,
  isPhraseAudioDue
} from '../src/renderer/src/utils/phrasebook-audio-queue.ts'

function makePhrase(overrides: Partial<SavedPhrase> & { id: number; phrase: string }): SavedPhrase {
  return {
    ipa: null,
    meaningPt: null,
    tag: 'listening',
    source: 'dictation',
    createdAt: '2026-12-18T10:00:00.000Z',
    audioAttemptsCount: 0,
    audioCorrectCount: 0,
    nextReviewAt: null,
    fsrsState: 'new',
    fsrsStability: 0,
    fsrsDifficulty: 0,
    fsrsReps: 0,
    fsrsLapses: 0,
    lastReviewedAt: null,
    ...overrides
  }
}

describe('Phrasebook Audio Flashcards Queue', () => {
  it('orders overdue cards first, then newest unreviewed cards, excluding future cards by default', () => {
    const nowMs = Date.parse('2026-12-20T12:00:00.000Z')
    const phrases: SavedPhrase[] = [
      makePhrase({
        id: 1,
        phrase: 'future card',
        fsrsState: 'review',
        nextReviewAt: '2026-12-25T12:00:00.000Z'
      }),
      makePhrase({
        id: 2,
        phrase: 'older new card',
        createdAt: '2026-12-17T10:00:00.000Z'
      }),
      makePhrase({
        id: 3,
        phrase: 'overdue recent',
        fsrsState: 'learning',
        nextReviewAt: '2026-12-20T10:00:00.000Z'
      }),
      makePhrase({
        id: 4,
        phrase: 'newest new card',
        createdAt: '2026-12-19T18:00:00.000Z'
      }),
      makePhrase({
        id: 5,
        phrase: 'overdue oldest',
        fsrsState: 'review',
        nextReviewAt: '2026-12-19T08:00:00.000Z'
      })
    ]

    assert.equal(isPhraseAudioDue(phrases[0]!, nowMs), false)
    assert.equal(isPhraseAudioDue(phrases[1]!, nowMs), true)
    assert.equal(isPhraseAudioDue(phrases[2]!, nowMs), true)
    assert.equal(countDueAudioFlashcards(phrases, nowMs), 4)

    const dueQueue = buildAudioFlashcardQueue(phrases, { nowMs })
    assert.deepEqual(
      dueQueue.map((item) => item.id),
      [5, 3, 4, 2]
    )

    const fullQueue = buildAudioFlashcardQueue(phrases, {
      nowMs,
      includeUpcoming: true
    })
    assert.deepEqual(
      fullQueue.map((item) => item.id),
      [5, 3, 4, 2, 1]
    )
  })
})
