import { asc, desc, eq, inArray, sql } from 'drizzle-orm'
import {
  ActivityAttemptDataSchema,
  ActivityPayloadSchema,
  CheatSheetItemSchema,
  type ActivityAttemptRecord,
  type CompleteLessonActivityRequest,
  type CompleteLessonActivityResponse,
  type DailyStudyPoint,
  type DeleteSavedPhraseRequest,
  type GeneratedTrack,
  type GetTrackLessonsRequest,
  type LearningTrackProgress,
  type LessonActivityRecord,
  type LessonSummary,
  type ListeningDiagnosticRecord,
  type PhonemeCategoryStats,
  type PhonemeError,
  type PracticeItem,
  type ResolvePhonemeErrorRequest,
  type ReviewPhrasebookAudioRequest,
  type SaveCustomPhraseRequest,
  type SaveCustomPhraseResponse,
  type SaveListeningDiagnosticRequest,
  type SavePhrasebookItemRequest,
  type SavePhrasebookItemResponse,
  type SaveSessionRequest,
  type SavedPhrase,
  type StudySession,
  type StudyStats,
  type TrackSourceType,
  type UpdatePracticeReviewRequest
} from '../../shared/ipc-contracts'
import { scheduleFsrsByRating, scheduleFsrsReview } from '../services/fsrs'
import { getDb } from './connection'
import {
  learningTracks,
  lessonActivities,
  lessonActivityAttempts,
  lessons,
  listeningDiagnostics,
  phonemeErrors,
  practiceItems,
  savedPhrases,
  studySessions
} from './schema'

const MASTERY_THRESHOLD_SCORE = 75
const MAX_ATTEMPTS_PER_ACTIVITY = 10

function toDayKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function calculateStreakDays(isoDates: string[]): number {
  if (isoDates.length === 0) return 0

  const uniqueDays = new Set(isoDates.map((iso) => toDayKey(new Date(iso))))
  const cursor = new Date()
  cursor.setHours(0, 0, 0, 0)

  if (!uniqueDays.has(toDayKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1)
    if (!uniqueDays.has(toDayKey(cursor))) {
      return 0
    }
  }

  let streak = 0
  while (uniqueDays.has(toDayKey(cursor))) {
    streak += 1
    cursor.setDate(cursor.getDate() - 1)
  }
  return streak
}

const LONGITUDINAL_WINDOW_DAYS = 30

function buildDailyHistory(
  rows: Array<{ durationSeconds: number; score: number | null; createdAt: string }>,
  daysCount: number = LONGITUDINAL_WINDOW_DAYS
): DailyStudyPoint[] {
  const buckets = new Map<
    string,
    { totalSeconds: number; sessionsCount: number; scoreSum: number; scoreCount: number }
  >()

  for (const row of rows) {
    const dayKey = toDayKey(new Date(row.createdAt))
    const current = buckets.get(dayKey) ?? {
      totalSeconds: 0,
      sessionsCount: 0,
      scoreSum: 0,
      scoreCount: 0
    }
    current.totalSeconds += row.durationSeconds
    current.sessionsCount += 1
    if (row.score !== null) {
      current.scoreSum += row.score
      current.scoreCount += 1
    }
    buckets.set(dayKey, current)
  }

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const history: DailyStudyPoint[] = []
  for (let offset = daysCount - 1; offset >= 0; offset -= 1) {
    const day = new Date(today)
    day.setDate(today.getDate() - offset)
    const key = toDayKey(day)
    const bucket = buckets.get(key)
    history.push({
      date: key,
      focusMinutes: bucket ? Math.round((bucket.totalSeconds / 60) * 10) / 10 : 0,
      sessionsCount: bucket?.sessionsCount ?? 0,
      averageScore:
        bucket && bucket.scoreCount > 0
          ? Math.round(bucket.scoreSum / bucket.scoreCount)
          : null
    })
  }

  return history
}

function buildCategoryProgress(
  items: Array<{
    category: string
    attemptsCount: number
    lastScore: number | null
    nextReviewAt: string | null
    fsrsStability: number
    fsrsLapses: number
  }>
): PhonemeCategoryStats[] {
  const nowMs = Date.now()
  const groups = new Map<
    string,
    {
      totalItems: number
      practicedItems: number
      masteredItems: number
      dueItems: number
      scoreSum: number
      scoreCount: number
      stabilitySum: number
      totalLapses: number
    }
  >()

  for (const item of items) {
    const group = groups.get(item.category) ?? {
      totalItems: 0,
      practicedItems: 0,
      masteredItems: 0,
      dueItems: 0,
      scoreSum: 0,
      scoreCount: 0,
      stabilitySum: 0,
      totalLapses: 0
    }
    group.totalItems += 1
    if (item.attemptsCount > 0) {
      group.practicedItems += 1
      group.stabilitySum += item.fsrsStability
    }
    if (item.lastScore !== null) {
      group.scoreSum += item.lastScore
      group.scoreCount += 1
      if (item.lastScore >= MASTERY_THRESHOLD_SCORE) {
        group.masteredItems += 1
      }
    }
    if (item.nextReviewAt === null || Date.parse(item.nextReviewAt) <= nowMs) {
      group.dueItems += 1
    }
    group.totalLapses += item.fsrsLapses
    groups.set(item.category, group)
  }

  return Array.from(groups.entries())
    .map(([category, group]) => ({
      category,
      totalItems: group.totalItems,
      practicedItems: group.practicedItems,
      masteredItems: group.masteredItems,
      dueItems: group.dueItems,
      averageScore:
        group.scoreCount > 0 ? Math.round(group.scoreSum / group.scoreCount) : null,
      averageStabilityDays:
        group.practicedItems > 0
          ? Math.round((group.stabilitySum / group.practicedItems) * 10) / 10
          : 0,
      totalLapses: group.totalLapses
    }))
    .sort((a, b) => {
      if (a.practicedItems > 0 && b.practicedItems === 0) return -1
      if (a.practicedItems === 0 && b.practicedItems > 0) return 1
      if (b.practicedItems !== a.practicedItems) return b.practicedItems - a.practicedItems
      return a.category.localeCompare(b.category)
    })
}

export function getStudyStats(): StudyStats {
  const db = getDb()

  const recentRows = db
    .select()
    .from(studySessions)
    .orderBy(desc(studySessions.id))
    .limit(10)
    .all()

  const allRows = db
    .select({
      type: studySessions.type,
      durationSeconds: studySessions.durationSeconds,
      score: studySessions.score,
      createdAt: studySessions.createdAt
    })
    .from(studySessions)
    .all()

  const practiceSummaryRows = db
    .select({
      category: practiceItems.category,
      attemptsCount: practiceItems.attemptsCount,
      lastScore: practiceItems.lastScore,
      nextReviewAt: practiceItems.nextReviewAt,
      fsrsStability: practiceItems.fsrsStability,
      fsrsLapses: practiceItems.fsrsLapses
    })
    .from(practiceItems)
    .all()

  const totalSessions = allRows.length
  const totalSeconds = allRows.reduce((sum, row) => sum + row.durationSeconds, 0)
  const todayKey = toDayKey(new Date())
  let todaySeconds = 0
  let todayPomodoroCount = 0
  for (const row of allRows) {
    if (toDayKey(new Date(row.createdAt)) === todayKey) {
      todaySeconds += row.durationSeconds
      if (row.type === 'pomodoro') {
        todayPomodoroCount += 1
      }
    }
  }

  const scoredRows = allRows.filter((row): row is typeof row & { score: number } => row.score !== null)
  const averageScore =
    scoredRows.length > 0
      ? Math.round(scoredRows.reduce((sum, row) => sum + row.score, 0) / scoredRows.length)
      : 0

  return {
    currentStreakDays: calculateStreakDays(allRows.map((row) => row.createdAt)),
    totalFocusMinutes: Math.round((totalSeconds / 60) * 10) / 10,
    todayFocusMinutes: Math.round((todaySeconds / 60) * 10) / 10,
    todayPomodoroCount,
    averageScore,
    totalSessions,
    recentSessions: recentRows,
    dailyHistory: buildDailyHistory(allRows),
    categoryProgress: buildCategoryProgress(practiceSummaryRows)
  }
}

export function saveStudySession(input: SaveSessionRequest): StudySession {
  const db = getDb()
  return db
    .insert(studySessions)
    .values({
      type: input.type,
      durationSeconds: input.durationSeconds,
      score: input.score
    })
    .returning()
    .get()
}

export function getLearningTracksProgress(): LearningTrackProgress[] {
  const db = getDb()
  const tracks = db
    .select()
    .from(learningTracks)
    .orderBy(asc(learningTracks.orderIndex), asc(learningTracks.id))
    .all()

  const items = db
    .select()
    .from(practiceItems)
    .orderBy(asc(practiceItems.orderIndex), asc(practiceItems.id))
    .all()

  const allLessons = db
    .select({
      trackId: lessons.trackId,
      xpReward: lessons.xpReward,
      completedAt: lessons.completedAt
    })
    .from(lessons)
    .all()

  return tracks.map((track) => {
    const trackItems = items.filter((item) => item.trackId === track.id)
    const completedItems = trackItems.filter(
      (item) => item.lastScore !== null && item.lastScore >= MASTERY_THRESHOLD_SCORE
    ).length
    const nextPending = trackItems.find(
      (item) => item.lastScore === null || item.lastScore < MASTERY_THRESHOLD_SCORE
    )

    const trackLessons = allLessons.filter((lesson) => lesson.trackId === track.id)
    const completedTrackLessons = trackLessons.filter(
      (lesson) => lesson.completedAt !== null
    )
    const totalXp = trackLessons.reduce((sum, lesson) => sum + lesson.xpReward, 0)
    const earnedXp = completedTrackLessons.reduce(
      (sum, lesson) => sum + lesson.xpReward,
      0
    )

    return {
      id: track.id,
      slug: track.slug,
      titlePt: track.titlePt,
      titleEn: track.titleEn,
      descriptionPt: track.descriptionPt,
      descriptionEn: track.descriptionEn,
      level: track.level,
      category: track.category,
      sourceType: track.sourceType,
      orderIndex: track.orderIndex,
      totalItems: trackItems.length,
      completedItems,
      nextItemId: nextPending?.id ?? trackItems[0]?.id ?? null,
      totalLessons: trackLessons.length,
      completedLessons: completedTrackLessons.length,
      totalXp,
      earnedXp
    }
  })
}

type SelectExecutor = Pick<ReturnType<typeof getDb>, 'select'>

function parseAttemptRecord(
  row: typeof lessonActivityAttempts.$inferSelect
): ActivityAttemptRecord | null {
  try {
    const parsed = ActivityAttemptDataSchema.safeParse(JSON.parse(row.payloadJson))
    if (!parsed.success || parsed.data.type !== row.activityType) {
      return null
    }
    return {
      id: row.id,
      activityId: row.activityId,
      activityType: row.activityType,
      data: parsed.data,
      score: row.score,
      createdAt: row.createdAt
    }
  } catch {
    return null
  }
}

function loadAttemptsByActivityIds(
  executor: SelectExecutor,
  activityIds: number[]
): Map<number, ActivityAttemptRecord[]> {
  const attemptsMap = new Map<number, ActivityAttemptRecord[]>()
  if (activityIds.length === 0) {
    return attemptsMap
  }

  const rows = executor
    .select()
    .from(lessonActivityAttempts)
    .where(inArray(lessonActivityAttempts.activityId, activityIds))
    .orderBy(desc(lessonActivityAttempts.createdAt), desc(lessonActivityAttempts.id))
    .all()

  for (const row of rows) {
    const mapped = parseAttemptRecord(row)
    if (!mapped) continue

    const list = attemptsMap.get(row.activityId)
    if (!list) {
      attemptsMap.set(row.activityId, [mapped])
    } else if (list.length < MAX_ATTEMPTS_PER_ACTIVITY) {
      list.push(mapped)
    }
  }

  return attemptsMap
}

function mapLessonActivityRow(
  row: typeof lessonActivities.$inferSelect,
  attempts: ActivityAttemptRecord[]
): LessonActivityRecord {
  return {
    id: row.id,
    lessonId: row.lessonId,
    stepOrder: row.stepOrder,
    activityType: row.activityType,
    payload: ActivityPayloadSchema.parse(JSON.parse(row.payloadJson)),
    completed: Boolean(row.completed),
    score: row.score,
    updatedAt: row.updatedAt,
    attempts
  }
}

export function getTrackLessons(input: GetTrackLessonsRequest): LessonSummary[] {
  const db = getDb()
  const trackLessons = db
    .select()
    .from(lessons)
    .where(eq(lessons.trackId, input.trackId))
    .orderBy(asc(lessons.orderIndex), asc(lessons.id))
    .all()

  if (trackLessons.length === 0) {
    return []
  }

  const lessonIds = trackLessons.map((lesson) => lesson.id)
  const rawActivities = db
    .select()
    .from(lessonActivities)
    .where(inArray(lessonActivities.lessonId, lessonIds))
    .orderBy(asc(lessonActivities.stepOrder), asc(lessonActivities.id))
    .all()

  const attemptsByActivity = loadAttemptsByActivityIds(
    db,
    rawActivities.map((row) => row.id)
  )

  const activitiesByLesson = new Map<number, LessonActivityRecord[]>()
  for (const row of rawActivities) {
    const mapped = mapLessonActivityRow(row, attemptsByActivity.get(row.id) ?? [])

    const list = activitiesByLesson.get(row.lessonId)
    if (list) {
      list.push(mapped)
    } else {
      activitiesByLesson.set(row.lessonId, [mapped])
    }
  }

  return trackLessons.map((lesson) => ({
    id: lesson.id,
    trackId: lesson.trackId,
    slug: lesson.slug,
    titlePt: lesson.titlePt,
    titleEn: lesson.titleEn,
    xpReward: lesson.xpReward,
    cheatSheet: CheatSheetItemSchema.array().parse(JSON.parse(lesson.cheatSheetJson)),
    orderIndex: lesson.orderIndex,
    bestScore: lesson.bestScore,
    completedAt: lesson.completedAt,
    activities: activitiesByLesson.get(lesson.id) ?? []
  }))
}

export function completeLessonActivity(
  input: CompleteLessonActivityRequest
): CompleteLessonActivityResponse {
  const db = getDb()
  const now = new Date().toISOString()
  const roundedScore = Math.round(input.score)

  return db.transaction((tx) => {
    const updatedRow = tx
      .update(lessonActivities)
      .set({
        completed: true,
        score: roundedScore,
        updatedAt: now
      })
      .where(eq(lessonActivities.id, input.activityId))
      .returning()
      .get()

    if (!updatedRow) {
      throw new Error(`Lesson activity #${input.activityId} not found`)
    }

    if (input.attempt) {
      if (input.attempt.type !== updatedRow.activityType) {
        throw new Error(
          `Attempt type "${input.attempt.type}" does not match activity type "${updatedRow.activityType}"`
        )
      }

      tx.insert(lessonActivityAttempts)
        .values({
          activityId: updatedRow.id,
          activityType: updatedRow.activityType,
          payloadJson: JSON.stringify(input.attempt),
          score: roundedScore,
          createdAt: now
        })
        .run()
    }

    const siblings = tx
      .select()
      .from(lessonActivities)
      .where(eq(lessonActivities.lessonId, updatedRow.lessonId))
      .all()

    const lesson = tx
      .select()
      .from(lessons)
      .where(eq(lessons.id, updatedRow.lessonId))
      .get()

    if (!lesson) {
      throw new Error(`Lesson #${updatedRow.lessonId} not found`)
    }

    const lessonCompleted =
      siblings.length > 0 && siblings.every((item) => Boolean(item.completed))

    let xpEarned = 0
    if (lessonCompleted) {
      const scored = siblings.filter(
        (item): item is typeof item & { score: number } => item.score !== null
      )
      const averageScore =
        scored.length > 0
          ? Math.round(scored.reduce((sum, item) => sum + item.score, 0) / scored.length)
          : roundedScore

      const isFirstCompletion = lesson.completedAt === null
      if (isFirstCompletion) {
        xpEarned = lesson.xpReward
      }

      tx.update(lessons)
        .set({
          completedAt: lesson.completedAt ?? now,
          bestScore: Math.max(lesson.bestScore ?? 0, averageScore)
        })
        .where(eq(lessons.id, lesson.id))
        .run()
    }

    const attempts = loadAttemptsByActivityIds(tx, [updatedRow.id]).get(updatedRow.id) ?? []

    return {
      activity: mapLessonActivityRow(updatedRow, attempts),
      lessonCompleted,
      xpEarned
    }
  })
}

export function upsertGeneratedCurriculumTracks(
  tracks: GeneratedTrack[],
  sourceType: TrackSourceType = 'seed'
): number {
  if (tracks.length === 0) return 0
  const db = getDb()

  return db.transaction((tx) => {
    let syncedTracks = 0

    for (const track of tracks) {
      const savedTrack = tx
        .insert(learningTracks)
        .values({
          slug: track.slug,
          titlePt: track.titlePt,
          titleEn: track.titleEn,
          descriptionPt: track.descriptionPt,
          descriptionEn: track.descriptionEn,
          level: track.level,
          category: track.category,
          sourceType,
          orderIndex: track.orderIndex
        })
        .onConflictDoUpdate({
          target: learningTracks.slug,
          set: {
            titlePt: track.titlePt,
            titleEn: track.titleEn,
            descriptionPt: track.descriptionPt,
            descriptionEn: track.descriptionEn,
            level: track.level,
            category: track.category,
            sourceType,
            orderIndex: track.orderIndex
          }
        })
        .returning()
        .get()

      track.lessons.forEach((lesson, lessonIndex) => {
        const cheatSheetJson = JSON.stringify(lesson.cheatSheet)
        const savedLesson = tx
          .insert(lessons)
          .values({
            trackId: savedTrack.id,
            slug: lesson.slug,
            titlePt: lesson.titlePt,
            titleEn: lesson.titleEn,
            xpReward: lesson.xpReward,
            cheatSheetJson,
            orderIndex: lessonIndex + 1
          })
          .onConflictDoUpdate({
            target: lessons.slug,
            set: {
              trackId: savedTrack.id,
              titlePt: lesson.titlePt,
              titleEn: lesson.titleEn,
              xpReward: lesson.xpReward,
              cheatSheetJson,
              orderIndex: lessonIndex + 1
            }
          })
          .returning()
          .get()

        for (const activity of lesson.activities) {
          const payloadJson = JSON.stringify(activity.payload)
          tx.insert(lessonActivities)
            .values({
              lessonId: savedLesson.id,
              stepOrder: activity.stepOrder,
              activityType: activity.payload.type,
              payloadJson
            })
            .onConflictDoUpdate({
              target: [lessonActivities.lessonId, lessonActivities.stepOrder],
              set: {
                activityType: activity.payload.type,
                payloadJson
              }
            })
            .run()
        }
      })

      syncedTracks += 1
    }

    return syncedTracks
  })
}

export function getPracticeItems(): PracticeItem[] {
  const db = getDb()
  return db
    .select()
    .from(practiceItems)
    .orderBy(
      asc(practiceItems.trackId),
      asc(practiceItems.orderIndex),
      asc(practiceItems.id)
    )
    .all()
}

export function updatePracticeReview(input: UpdatePracticeReviewRequest): PracticeItem {
  const db = getDb()

  return db.transaction((tx) => {
    const existing = tx
      .select()
      .from(practiceItems)
      .where(eq(practiceItems.id, input.itemId))
      .get()

    if (!existing) {
      throw new Error(`Practice item #${input.itemId} not found`)
    }

    const scheduled = scheduleFsrsReview(
      {
        state: existing.fsrsState,
        stability: existing.fsrsStability,
        difficulty: existing.fsrsDifficulty,
        reps: existing.fsrsReps,
        lapses: existing.fsrsLapses,
        lastReviewedAt: existing.lastReviewedAt
      },
      input.score
    )

    return tx
      .update(practiceItems)
      .set({
        attemptsCount: existing.attemptsCount + 1,
        lastScore: input.score,
        nextReviewAt: input.nextReviewAt ?? scheduled.nextReviewAt,
        fsrsState: scheduled.state,
        fsrsStability: scheduled.stability,
        fsrsDifficulty: scheduled.difficulty,
        fsrsReps: scheduled.reps,
        fsrsLapses: scheduled.lapses,
        lastReviewedAt: scheduled.lastReviewedAt
      })
      .where(eq(practiceItems.id, input.itemId))
      .returning()
      .get()
  })
}

function normalizePhonemeWord(raw: string): string {
  return raw
    .trim()
    .replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')
    .toLowerCase()
}

export function getPhonemeErrors(): PhonemeError[] {
  const db = getDb()
  const rows = db
    .select()
    .from(phonemeErrors)
    .orderBy(desc(phonemeErrors.updatedAt), desc(phonemeErrors.id))
    .all()

  const grouped = new Map<string, PhonemeError>()
  for (const row of rows) {
    const key = normalizePhonemeWord(row.word) || row.word.toLowerCase()
    const existing = grouped.get(key)
    if (!existing) {
      grouped.set(key, { ...row, word: key })
    } else {
      existing.occurrences += row.occurrences
    }
  }

  return Array.from(grouped.values()).sort(
    (a, b) =>
      b.occurrences - a.occurrences || b.updatedAt.localeCompare(a.updatedAt)
  )
}

export function resolvePhonemeError(
  input: ResolvePhonemeErrorRequest
): { deleted: boolean } {
  const db = getDb()
  const target = db
    .select()
    .from(phonemeErrors)
    .where(eq(phonemeErrors.id, input.id))
    .get()

  if (!target) {
    return { deleted: false }
  }

  const targetKey = normalizePhonemeWord(target.word)
  const matchingIds = db
    .select({ id: phonemeErrors.id, word: phonemeErrors.word })
    .from(phonemeErrors)
    .all()
    .filter((row) =>
      targetKey ? normalizePhonemeWord(row.word) === targetKey : row.id === input.id
    )
    .map((row) => row.id)

  if (matchingIds.length === 0) {
    return { deleted: false }
  }

  db.delete(phonemeErrors).where(inArray(phonemeErrors.id, matchingIds)).run()
  return { deleted: true }
}

export function insertCustomPracticeItems(
  items: Array<{
    sentence: string
    ipa: string
    category: string
    promptPt: string
    contrastHint: string
    activityType: 'pronunciation' | 'minimal_pair'
  }>
): PracticeItem[] {
  if (items.length === 0) return []
  const db = getDb()
  const created: PracticeItem[] = []

  for (const item of items) {
    const inserted = db
      .insert(practiceItems)
      .values({
        trackId: null,
        activityType: item.activityType,
        sentence: item.sentence,
        ipa: item.ipa,
        category: item.category,
        promptPt: item.promptPt,
        contrastHint: item.contrastHint,
        orderIndex: 99
      })
      .onConflictDoNothing()
      .returning()
      .get()

    if (inserted) {
      created.push(inserted)
    }
  }

  return created
}

export function saveCustomPracticePhrase(
  input: SaveCustomPhraseRequest
): SaveCustomPhraseResponse {
  const db = getDb()
  const normalizedSentence = input.sentence.trim().replace(/\s+/g, ' ')

  const existing = db
    .select()
    .from(practiceItems)
    .where(sql`lower(${practiceItems.sentence}) = ${normalizedSentence.toLowerCase()}`)
    .get()

  if (existing) {
    return { item: existing, alreadyExists: true }
  }

  const inserted = db
    .insert(practiceItems)
    .values({
      trackId: null,
      activityType: input.activityType ?? 'pronunciation',
      sentence: normalizedSentence,
      ipa: input.ipa.trim(),
      category: input.category.trim() || 'Custom Phrase',
      promptPt: input.promptPt?.trim() || null,
      contrastHint: input.contrastHint?.trim() || null,
      orderIndex: 99
    })
    .onConflictDoNothing()
    .returning()
    .get()

  if (inserted) {
    return { item: inserted, alreadyExists: false }
  }

  const fallback = db
    .select()
    .from(practiceItems)
    .where(eq(practiceItems.sentence, normalizedSentence))
    .get()

  if (!fallback) {
    throw new Error('Failed to persist custom phrase.')
  }

  return { item: fallback, alreadyExists: true }
}

export function upsertPhonemeErrors(
  errors: Array<{ word: string; expectedSound: string; userIssue: string }>
): void {
  if (errors.length === 0) return

  const db = getDb()
  const now = new Date().toISOString()

  db.transaction((tx) => {
    for (const item of errors) {
      const normalizedWord = normalizePhonemeWord(item.word)
      if (!normalizedWord) continue

      const existingRows = tx
        .select()
        .from(phonemeErrors)
        .where(eq(phonemeErrors.word, normalizedWord))
        .orderBy(desc(phonemeErrors.updatedAt), desc(phonemeErrors.id))
        .all()

      if (existingRows.length === 0) {
        tx.insert(phonemeErrors)
          .values({
            word: normalizedWord,
            expectedSound: item.expectedSound,
            userIssue: item.userIssue,
            occurrences: 1,
            updatedAt: now
          })
          .run()
        continue
      }

      const [primary, ...duplicates] = existingRows
      const totalOccurrences =
        existingRows.reduce((sum, row) => sum + row.occurrences, 0) + 1

      if (duplicates.length > 0) {
        tx.delete(phonemeErrors)
          .where(
            inArray(
              phonemeErrors.id,
              duplicates.map((row) => row.id)
            )
          )
          .run()
      }

      tx.update(phonemeErrors)
        .set({
          expectedSound: item.expectedSound,
          userIssue: item.userIssue,
          occurrences: totalOccurrences,
          updatedAt: now
        })
        .where(eq(phonemeErrors.id, primary.id))
        .run()
    }
  })
}

function normalizePhrasebookKey(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase()
}

function normalizePhrasebookTag(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '_')
    .replace(/[^a-z0-9_-]/g, '')
  return cleaned || 'general'
}

const SAVED_PHRASE_PROJECTION = {
  id: savedPhrases.id,
  phrase: savedPhrases.phrase,
  ipa: savedPhrases.ipa,
  meaningPt: savedPhrases.meaningPt,
  tag: savedPhrases.tag,
  source: savedPhrases.source,
  createdAt: savedPhrases.createdAt,
  audioAttemptsCount: savedPhrases.audioAttemptsCount,
  audioCorrectCount: savedPhrases.audioCorrectCount,
  nextReviewAt: savedPhrases.nextReviewAt,
  fsrsState: savedPhrases.fsrsState,
  fsrsStability: savedPhrases.fsrsStability,
  fsrsDifficulty: savedPhrases.fsrsDifficulty,
  fsrsReps: savedPhrases.fsrsReps,
  fsrsLapses: savedPhrases.fsrsLapses,
  lastReviewedAt: savedPhrases.lastReviewedAt
}

export function getSavedPhrases(): SavedPhrase[] {
  const db = getDb()
  return db
    .select(SAVED_PHRASE_PROJECTION)
    .from(savedPhrases)
    .orderBy(desc(savedPhrases.createdAt), desc(savedPhrases.id))
    .all()
}

export function savePhrasebookItem(
  input: SavePhrasebookItemRequest
): SavePhrasebookItemResponse {
  const db = getDb()
  const cleanedPhrase = input.phrase.trim().replace(/\s+/g, ' ')
  const normalizedKey = normalizePhrasebookKey(cleanedPhrase)
  const normalizedTag = normalizePhrasebookTag(input.tag)

  const existing = db
    .select(SAVED_PHRASE_PROJECTION)
    .from(savedPhrases)
    .where(eq(savedPhrases.normalizedPhrase, normalizedKey))
    .get()

  if (existing) {
    return { item: existing, alreadyExists: true }
  }

  const inserted = db
    .insert(savedPhrases)
    .values({
      phrase: cleanedPhrase,
      normalizedPhrase: normalizedKey,
      ipa: input.ipa?.trim() || null,
      meaningPt: input.meaningPt?.trim() || null,
      tag: normalizedTag,
      source: input.source,
      createdAt: new Date().toISOString()
    })
    .returning(SAVED_PHRASE_PROJECTION)
    .get()

  return { item: inserted, alreadyExists: false }
}

export function reviewPhrasebookAudio(
  input: ReviewPhrasebookAudioRequest
): SavedPhrase {
  const db = getDb()

  return db.transaction((tx) => {
    const existing = tx
      .select()
      .from(savedPhrases)
      .where(eq(savedPhrases.id, input.id))
      .get()

    if (!existing) {
      throw new Error(`Saved phrase #${input.id} not found`)
    }

    const scheduled = scheduleFsrsByRating(
      {
        state: existing.fsrsState,
        stability: existing.fsrsStability,
        difficulty: existing.fsrsDifficulty,
        reps: existing.fsrsReps,
        lapses: existing.fsrsLapses,
        lastReviewedAt: existing.lastReviewedAt
      },
      input.rating
    )

    const recognized = input.rating >= 3 ? 1 : 0

    return tx
      .update(savedPhrases)
      .set({
        audioAttemptsCount: existing.audioAttemptsCount + 1,
        audioCorrectCount: existing.audioCorrectCount + recognized,
        nextReviewAt: scheduled.nextReviewAt,
        fsrsState: scheduled.state,
        fsrsStability: scheduled.stability,
        fsrsDifficulty: scheduled.difficulty,
        fsrsReps: scheduled.reps,
        fsrsLapses: scheduled.lapses,
        lastReviewedAt: scheduled.lastReviewedAt
      })
      .where(eq(savedPhrases.id, input.id))
      .returning(SAVED_PHRASE_PROJECTION)
      .get()
  })
}

export function deleteSavedPhrase(
  input: DeleteSavedPhraseRequest
): { deleted: boolean } {
  const db = getDb()
  const deleted = db
    .delete(savedPhrases)
    .where(eq(savedPhrases.id, input.id))
    .returning({ id: savedPhrases.id })
    .get()
  return { deleted: Boolean(deleted) }
}

export function getListeningDiagnostics(): ListeningDiagnosticRecord[] {
  const db = getDb()
  return db
    .select()
    .from(listeningDiagnostics)
    .orderBy(desc(listeningDiagnostics.createdAt), desc(listeningDiagnostics.id))
    .limit(30)
    .all()
}

export function saveListeningDiagnostic(
  input: SaveListeningDiagnosticRequest
): ListeningDiagnosticRecord {
  const db = getDb()
  const now = new Date().toISOString()

  return db.transaction((tx) => {
    const inserted = tx
      .insert(listeningDiagnostics)
      .values({
        setId: input.setId,
        level: input.level,
        recognitionScore: input.recognitionScore,
        segmentationScore: input.segmentationScore,
        comprehensionScore: input.comprehensionScore,
        speedScore: input.speedScore,
        overallScore: input.overallScore,
        primaryBottleneck: input.primaryBottleneck,
        speedOutcome: input.speedOutcome,
        createdAt: now
      })
      .returning()
      .get()

    tx.insert(studySessions)
      .values({
        type: 'pronunciation',
        durationSeconds: Math.max(30, input.durationSeconds),
        score: input.overallScore,
        createdAt: now
      })
      .run()

    return inserted
  })
}
