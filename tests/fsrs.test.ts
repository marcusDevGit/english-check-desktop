import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  computeRetrievability,
  scheduleFsrsByRating,
  scheduleFsrsReview,
  scoreToFsrsRating,
  type FsrsCardSnapshot
} from '../src/main/services/fsrs.ts'

const NEW_CARD: FsrsCardSnapshot = {
  state: 'new',
  stability: 0,
  difficulty: 0,
  reps: 0,
  lapses: 0,
  lastReviewedAt: null
}

describe('FSRS Adaptive Spaced Repetition Scheduler', () => {
  it('maps 0-100 study scores to FSRS ratings cleanly', () => {
    assert.equal(scoreToFsrsRating(95), 4)
    assert.equal(scoreToFsrsRating(85), 3)
    assert.equal(scoreToFsrsRating(72), 2)
    assert.equal(scoreToFsrsRating(55), 1)
  })

  it('graduates high-scoring first review to review state and schedules multi-day interval', () => {
    const t0 = new Date('2026-12-01T12:00:00.000Z')
    const good = scheduleFsrsReview(NEW_CARD, 85, t0)
    const easy = scheduleFsrsReview(NEW_CARD, 96, t0)

    assert.equal(good.state, 'review')
    assert.equal(good.reps, 1)
    assert.equal(good.lapses, 0)
    assert.ok(good.intervalDays >= 3)
    assert.ok(easy.intervalDays > good.intervalDays)
    assert.ok(easy.difficulty < good.difficulty)
  })

  it('keeps low-scoring first review in short learning loop (4h)', () => {
    const t0 = new Date('2026-12-01T12:00:00.000Z')
    const again = scheduleFsrsReview(NEW_CARD, 52, t0)

    assert.equal(again.state, 'learning')
    assert.equal(again.intervalDays, 0)
    assert.equal(again.nextReviewAt, '2026-12-01T16:00:00.000Z')
    assert.equal(again.lapses, 0)
  })

  it('grows stability after elapsed days and drops stability + increments lapses on review lapse', () => {
    const t0 = new Date('2026-12-01T12:00:00.000Z')
    const first = scheduleFsrsReview(NEW_CARD, 86, t0)

    const t1 = new Date(t0.getTime() + first.intervalDays * 24 * 60 * 60 * 1000)
    const second = scheduleFsrsReview(
      {
        state: first.state,
        stability: first.stability,
        difficulty: first.difficulty,
        reps: first.reps,
        lapses: first.lapses,
        lastReviewedAt: first.lastReviewedAt
      },
      88,
      t1
    )

    assert.equal(second.state, 'review')
    assert.equal(second.reps, 2)
    assert.ok(second.stability > first.stability)
    assert.ok(second.intervalDays > first.intervalDays)

    const t2 = new Date(t1.getTime() + 10 * 24 * 60 * 60 * 1000)
    const lapsed = scheduleFsrsReview(
      {
        state: second.state,
        stability: second.stability,
        difficulty: second.difficulty,
        reps: second.reps,
        lapses: second.lapses,
        lastReviewedAt: second.lastReviewedAt
      },
      45,
      t2
    )

    assert.equal(lapsed.state, 'relearning')
    assert.equal(lapsed.lapses, 1)
    assert.ok(lapsed.stability < second.stability)
    assert.ok(lapsed.difficulty >= second.difficulty)
    assert.equal(lapsed.intervalDays, 0)
  })

  it('approaches 90% retrievability when elapsed days equal stability', () => {
    const r = computeRetrievability(10, 10)
    assert.ok(Math.abs(r - 0.9) < 0.0001)
  })

  it('schedules explicit FSRS ratings (1-4) directly for audio flashcards', () => {
    const t0 = new Date('2026-12-20T12:00:00.000Z')
    const missed = scheduleFsrsByRating(NEW_CARD, 1, t0)
    const hard = scheduleFsrsByRating(NEW_CARD, 2, t0)
    const good = scheduleFsrsByRating(NEW_CARD, 3, t0)
    const easy = scheduleFsrsByRating(NEW_CARD, 4, t0)

    assert.equal(missed.nextReviewAt, '2026-12-20T16:00:00.000Z')
    assert.equal(hard.nextReviewAt, '2026-12-21T00:00:00.000Z')
    assert.equal(good.state, 'review')
    assert.ok(easy.intervalDays > good.intervalDays)
  })
})
