import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { PracticeItem } from '../src/shared/ipc-contracts.ts'
import {
  formatDueLabel,
  sortPracticeQueue,
  type DueLabelStrings
} from '../src/renderer/src/components/review/review-utils.ts'

const LABELS: DueLabelStrings = {
  newReady: 'New',
  dueNow: 'Due now',
  inPrefix: 'In'
}

function makeItem(overrides: Partial<PracticeItem> & { id: number }): PracticeItem {
  return {
    trackId: 1,
    activityType: 'shadowing',
    category: 'Work',
    sentence: `Sentence ${overrides.id}`,
    ipa: '/test/',
    promptPt: null,
    contrastHint: null,
    orderIndex: overrides.id,
    attemptsCount: 0,
    lastScore: null,
    nextReviewAt: null,
    fsrsStability: 0,
    fsrsDifficulty: 0,
    fsrsState: 'new',
    fsrsReps: 0,
    fsrsLapses: 0,
    ...overrides
  }
}

describe('Review Deck sorting and due label helpers', () => {
  const nowMs = Date.parse('2026-12-02T12:00:00.000Z')

  it('formats new, overdue, hourly and daily review due labels', () => {
    assert.deepEqual(formatDueLabel(null, LABELS, nowMs), {
      label: 'New',
      isDue: true
    })
    assert.deepEqual(
      formatDueLabel('2026-12-02T11:30:00.000Z', LABELS, nowMs),
      { label: 'Due now', isDue: true }
    )
    assert.deepEqual(
      formatDueLabel('2026-12-02T15:00:00.000Z', LABELS, nowMs),
      { label: 'In 3h', isDue: false }
    )
    assert.deepEqual(
      formatDueLabel('2026-12-05T12:00:00.000Z', LABELS, nowMs),
      { label: 'In 3d', isDue: false }
    )
  })

  it('orders recently generated drills, then due items, then new items, then scheduled future items', () => {
    const futureItem = makeItem({
      id: 1,
      nextReviewAt: '2026-12-04T12:00:00.000Z'
    })
    const newItem = makeItem({ id: 2, nextReviewAt: null, orderIndex: 5 })
    const dueItem = makeItem({
      id: 3,
      nextReviewAt: '2026-12-02T10:00:00.000Z'
    })
    const recentAiItem = makeItem({
      id: 4,
      trackId: null,
      nextReviewAt: null
    })

    const ordered = sortPracticeQueue(
      [futureItem, newItem, dueItem, recentAiItem],
      [4],
      false,
      nowMs
    )
    assert.deepEqual(
      ordered.map((item) => item.id),
      [4, 3, 2, 1]
    )

    const aiOnly = sortPracticeQueue(
      [futureItem, newItem, dueItem, recentAiItem],
      [4],
      true,
      nowMs
    )
    assert.deepEqual(
      aiOnly.map((item) => item.id),
      [4]
    )
  })
})
