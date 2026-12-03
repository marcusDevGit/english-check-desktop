import type { PracticeItem } from '../../../../shared/ipc-contracts'

export interface DueLabelStrings {
  newReady: string
  dueNow: string
  inPrefix: string
}

/**
 * Formats an FSRS nextReviewAt ISO timestamp into a compact localized due badge.
 */
export function formatDueLabel(
  nextReviewAt: string | null,
  labels: DueLabelStrings,
  nowMs = Date.now()
): { label: string; isDue: boolean } {
  if (!nextReviewAt) {
    return { label: labels.newReady, isDue: true }
  }
  const diffMs = new Date(nextReviewAt).getTime() - nowMs
  if (diffMs <= 0) {
    return { label: labels.dueNow, isDue: true }
  }
  const hours = Math.ceil(diffMs / (1000 * 60 * 60))
  if (hours < 24) {
    return { label: `${labels.inPrefix} ${hours}h`, isDue: false }
  }
  return { label: `${labels.inPrefix} ${Math.ceil(hours / 24)}d`, isDue: false }
}

function getReviewPriorityBucket(
  item: PracticeItem,
  nowMs: number
): { bucket: number; sortKey: number } {
  if (item.nextReviewAt === null) {
    return {
      bucket: 1,
      sortKey: item.trackId === null ? -item.id : item.orderIndex
    }
  }
  const dueMs = Date.parse(item.nextReviewAt)
  if (!Number.isFinite(dueMs) || dueMs <= nowMs) {
    return { bucket: 0, sortKey: Number.isFinite(dueMs) ? dueMs : 0 }
  }
  return { bucket: 2, sortKey: dueMs }
}

/**
 * Filters and sorts practice queue items by recent AI generation, FSRS due status, and origin.
 */
export function sortPracticeQueue(
  items: PracticeItem[],
  recentGeneratedIds: number[],
  onlyAiFilter: boolean,
  nowMs = Date.now()
): PracticeItem[] {
  const recentSet = new Set(recentGeneratedIds)
  const filtered = onlyAiFilter
    ? items.filter((item) => item.trackId === null)
    : items

  return [...filtered].sort((a, b) => {
    const aRecent = recentSet.has(a.id) ? 0 : 1
    const bRecent = recentSet.has(b.id) ? 0 : 1
    if (aRecent !== bRecent) return aRecent - bRecent

    const pa = getReviewPriorityBucket(a, nowMs)
    const pb = getReviewPriorityBucket(b, nowMs)
    if (pa.bucket !== pb.bucket) return pa.bucket - pb.bucket
    if (pa.sortKey !== pb.sortKey) return pa.sortKey - pb.sortKey

    const aCustom = a.trackId === null ? 0 : 1
    const bCustom = b.trackId === null ? 0 : 1
    if (aCustom !== bCustom) return aCustom - bCustom

    return b.id - a.id
  })
}
