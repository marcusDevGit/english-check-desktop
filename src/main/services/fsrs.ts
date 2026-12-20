export type FsrsState = 'new' | 'learning' | 'review' | 'relearning'

export type FsrsRating = 1 | 2 | 3 | 4

export interface FsrsCardSnapshot {
  state: FsrsState
  stability: number
  difficulty: number
  reps: number
  lapses: number
  lastReviewedAt: string | null
}

export interface FsrsScheduleResult {
  rating: FsrsRating
  state: FsrsState
  stability: number
  difficulty: number
  reps: number
  lapses: number
  intervalDays: number
  lastReviewedAt: string
  nextReviewAt: string
}

// Default FSRS-4.5 parameters tuned for 90% target retention.
const FSRS_WEIGHTS = [
  0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474,
  0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755
] as const

const REQUEST_RETENTION = 0.9
const DECAY = -0.5
const FACTOR = 19 / 81
const MAXIMUM_INTERVAL_DAYS = 180
const MS_PER_HOUR = 60 * 60 * 1000
const MS_PER_DAY = 24 * MS_PER_HOUR

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000
}

function constrainDifficulty(difficulty: number): number {
  return clamp(difficulty, 1, 10)
}

function initStability(rating: FsrsRating): number {
  return Math.max(0.1, FSRS_WEIGHTS[rating - 1])
}

function initDifficulty(rating: FsrsRating): number {
  return constrainDifficulty(FSRS_WEIGHTS[4] - FSRS_WEIGHTS[5] * (rating - 3))
}

export function scoreToFsrsRating(score: number): FsrsRating {
  if (score >= 92) return 4 // Easy
  if (score >= 80) return 3 // Good
  if (score >= 68) return 2 // Hard
  return 1 // Again
}

export function computeRetrievability(elapsedDays: number, stability: number): number {
  const safeElapsed = Math.max(0, elapsedDays)
  const safeStability = Math.max(0.1, stability)
  return Math.pow(1 + (FACTOR * safeElapsed) / safeStability, DECAY)
}

function nextIntervalDays(stability: number): number {
  const raw = (stability / FACTOR) * (Math.pow(REQUEST_RETENTION, 1 / DECAY) - 1)
  return clamp(Math.round(raw), 1, MAXIMUM_INTERVAL_DAYS)
}

function nextDifficulty(currentDifficulty: number, rating: FsrsRating): number {
  const delta = currentDifficulty - FSRS_WEIGHTS[6] * (rating - 3)
  const meanReverted = FSRS_WEIGHTS[7] * initDifficulty(4) + (1 - FSRS_WEIGHTS[7]) * delta
  return constrainDifficulty(meanReverted)
}

function nextRecallStability(
  difficulty: number,
  stability: number,
  retrievability: number,
  rating: FsrsRating
): number {
  const hardPenalty = rating === 2 ? FSRS_WEIGHTS[15] : 1
  const easyBonus = rating === 4 ? FSRS_WEIGHTS[16] : 1
  const growth =
    Math.exp(FSRS_WEIGHTS[8]) *
    (11 - difficulty) *
    Math.pow(Math.max(0.1, stability), -FSRS_WEIGHTS[9]) *
    (Math.exp((1 - retrievability) * FSRS_WEIGHTS[10]) - 1) *
    hardPenalty *
    easyBonus

  return Math.max(0.1, stability * (1 + growth))
}

function nextForgetStability(
  difficulty: number,
  stability: number,
  retrievability: number
): number {
  const postLapse =
    FSRS_WEIGHTS[11] *
    Math.pow(difficulty, -FSRS_WEIGHTS[12]) *
    (Math.pow(Math.max(0.1, stability) + 1, FSRS_WEIGHTS[13]) - 1) *
    Math.exp((1 - retrievability) * FSRS_WEIGHTS[14])

  return Math.min(Math.max(0.1, stability), Math.max(0.1, postLapse))
}

function addHoursIso(baseDate: Date, hours: number): string {
  return new Date(baseDate.getTime() + hours * MS_PER_HOUR).toISOString()
}

function addDaysIso(baseDate: Date, days: number): string {
  return new Date(baseDate.getTime() + days * MS_PER_DAY).toISOString()
}

export function scheduleFsrsByRating(
  card: FsrsCardSnapshot,
  rating: FsrsRating,
  now: Date = new Date()
): FsrsScheduleResult {
  const nowIso = now.toISOString()
  const isFirstReview = card.state === 'new' || card.reps <= 0

  if (isFirstReview) {
    const stability = round4(initStability(rating))
    const difficulty = round4(initDifficulty(rating))

    if (rating === 1) {
      return {
        rating,
        state: 'learning',
        stability,
        difficulty,
        reps: 1,
        lapses: card.lapses,
        intervalDays: 0,
        lastReviewedAt: nowIso,
        nextReviewAt: addHoursIso(now, 4)
      }
    }

    if (rating === 2) {
      return {
        rating,
        state: 'learning',
        stability,
        difficulty,
        reps: 1,
        lapses: card.lapses,
        intervalDays: 0,
        lastReviewedAt: nowIso,
        nextReviewAt: addHoursIso(now, 12)
      }
    }

    const intervalDays = nextIntervalDays(stability)
    return {
      rating,
      state: 'review',
      stability,
      difficulty,
      reps: 1,
      lapses: card.lapses,
      intervalDays,
      lastReviewedAt: nowIso,
      nextReviewAt: addDaysIso(now, intervalDays)
    }
  }

  const lastMs = card.lastReviewedAt ? Date.parse(card.lastReviewedAt) : Number.NaN
  const elapsedDays = Number.isFinite(lastMs)
    ? Math.max(0, (now.getTime() - lastMs) / MS_PER_DAY)
    : 1
  const currentStability = Math.max(
    0.1,
    card.stability > 0 ? card.stability : initStability(rating)
  )
  const currentDifficulty =
    card.difficulty >= 1 && card.difficulty <= 10
      ? card.difficulty
      : initDifficulty(rating)
  const retrievability = computeRetrievability(elapsedDays, currentStability)
  const updatedDifficulty = round4(nextDifficulty(currentDifficulty, rating))
  const updatedReps = card.reps + 1

  if (rating === 1) {
    const updatedStability = round4(
      nextForgetStability(updatedDifficulty, currentStability, retrievability)
    )
    const updatedLapses = card.state === 'review' ? card.lapses + 1 : card.lapses
    return {
      rating,
      state:
        card.state === 'review' || card.state === 'relearning'
          ? 'relearning'
          : 'learning',
      stability: updatedStability,
      difficulty: updatedDifficulty,
      reps: updatedReps,
      lapses: updatedLapses,
      intervalDays: 0,
      lastReviewedAt: nowIso,
      nextReviewAt: addHoursIso(now, 4)
    }
  }

  const updatedStability = round4(
    nextRecallStability(updatedDifficulty, currentStability, retrievability, rating)
  )
  const intervalDays = nextIntervalDays(updatedStability)

  return {
    rating,
    state: rating === 2 && card.state === 'learning' ? 'learning' : 'review',
    stability: updatedStability,
    difficulty: updatedDifficulty,
    reps: updatedReps,
    lapses: card.lapses,
    intervalDays,
    lastReviewedAt: nowIso,
    nextReviewAt: addDaysIso(now, intervalDays)
  }
}

export function scheduleFsrsReview(
  card: FsrsCardSnapshot,
  score: number,
  now: Date = new Date()
): FsrsScheduleResult {
  return scheduleFsrsByRating(card, scoreToFsrsRating(score), now)
}
