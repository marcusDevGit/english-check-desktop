import assert from 'node:assert/strict'
import Database from 'better-sqlite3'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, it } from 'node:test'
import {
  stageSqliteBackupSnapshot,
  validateSqliteBackupFile
} from '../../src/main/database/backup-validation'
import {
  closeDatabase,
  getSqliteInstance,
  openDatabaseConnection
} from '../../src/main/database/connection'
import {
  completeLessonActivity,
  deleteSavedPhrase,
  getLearningTracksProgress,
  getListeningDiagnostics,
  getPhonemeErrors,
  getPracticeItems,
  getSavedPhrases,
  getStudyStats,
  getTrackLessons,
  resolvePhonemeError,
  reviewPhrasebookAudio,
  saveCustomPracticePhrase,
  saveListeningDiagnostic,
  savePhrasebookItem,
  saveStudySession,
  updatePracticeReview,
  upsertPhonemeErrors
} from '../../src/main/database/repository'
import { seedPracticeItems } from '../../src/main/database/seed'

const MIGRATIONS_FOLDER = resolve(process.cwd(), 'src/main/database/migrations')

describe('SQLite Repository & Drizzle Migrations Integration', () => {
  beforeEach(() => {
    closeDatabase()
    openDatabaseConnection(':memory:', MIGRATIONS_FOLDER)
    seedPracticeItems()
  })

  afterEach(() => {
    closeDatabase()
  })

  it('applies all migrations and runs seedPracticeItems idempotently', () => {
    const initialTracks = getLearningTracksProgress()
    const initialItems = getPracticeItems()
    assert.ok(initialTracks.length >= 3)
    assert.ok(initialItems.length >= 24)

    seedPracticeItems()
    assert.equal(getLearningTracksProgress().length, initialTracks.length)
    assert.equal(getPracticeItems().length, initialItems.length)
  })

  it('tracks study sessions, daily focus minutes, pomodoro count, and streak', () => {
    saveStudySession({ type: 'pomodoro', durationSeconds: 1500, score: null })
    saveStudySession({ type: 'pronunciation', durationSeconds: 60, score: 80 })
    saveStudySession({ type: 'writing', durationSeconds: 120, score: 90 })

    const stats = getStudyStats()
    assert.equal(stats.totalSessions, 3)
    assert.equal(stats.todayPomodoroCount, 1)
    assert.equal(stats.totalFocusMinutes, 28)
    assert.equal(stats.todayFocusMinutes, 28)
    assert.equal(stats.averageScore, 85)
    assert.equal(stats.currentStreakDays, 1)
    assert.equal(stats.dailyHistory.length, 30)
    const todayEntry = stats.dailyHistory[stats.dailyHistory.length - 1]
    assert.equal(todayEntry?.focusMinutes, 28)
    assert.equal(todayEntry?.sessionsCount, 3)
    assert.equal(todayEntry?.averageScore, 85)
    assert.ok(stats.categoryProgress.length > 0)
  })

  it('persists lesson attempts, enforces activity type match, caps at 10 attempts, and awards XP once', () => {
    const tracks = getLearningTracksProgress()
    const richTrack = tracks.find((t) => t.totalLessons > 0)
    assert.ok(richTrack, 'Expected at least one track with seeded lessons')

    const lessonsList = getTrackLessons({ trackId: richTrack.id })
    const lesson = lessonsList[0]
    assert.ok(lesson)
    assert.equal(lesson.activities.length, 5)

    const microWriting = lesson.activities.find((a) => a.activityType === 'micro_writing')
    assert.ok(microWriting)

    assert.throws(
      () =>
        completeLessonActivity({
          activityId: microWriting.id,
          score: 80,
          attempt: {
            type: 'open_qa',
            result: {
              score: 80,
              transcript: 'Wrong activity type test.',
              coveredTopics: ['test'],
              missingTopics: [],
              feedback: 'Should reject mismatch.',
              improvedAnswer: 'Should reject mismatch.'
            }
          }
        }),
      /does not match activity type/i
    )

    for (let i = 1; i <= 12; i++) {
      completeLessonActivity({
        activityId: microWriting.id,
        score: 70 + (i % 25),
        attempt: {
          type: 'micro_writing',
          draft: `Draft attempt #${i}`,
          result: {
            naturalnessScore: 70 + (i % 25),
            correctedText: `Corrected draft #${i}`,
            naturalAlternatives: [],
            explanations: [{ rule: 'Clarity', detail: `Note #${i}` }]
          }
        }
      })
    }

    const reloadedLesson = getTrackLessons({ trackId: richTrack.id }).find(
      (l) => l.id === lesson.id
    )!
    const reloadedMicroWriting = reloadedLesson.activities.find(
      (a) => a.id === microWriting.id
    )!
    assert.equal(reloadedMicroWriting.attempts.length, 10)
    assert.equal(
      reloadedMicroWriting.attempts[0]?.data.type === 'micro_writing'
        ? reloadedMicroWriting.attempts[0].data.draft
        : null,
      'Draft attempt #12'
    )

    let lastResponse = completeLessonActivity({
      activityId: microWriting.id,
      score: 90
    })
    assert.equal(lastResponse.lessonCompleted, false)
    assert.equal(lastResponse.xpEarned, 0)

    for (const act of lesson.activities) {
      if (act.id !== microWriting.id) {
        lastResponse = completeLessonActivity({ activityId: act.id, score: 85 })
      }
    }
    assert.equal(lastResponse.lessonCompleted, true)
    assert.equal(lastResponse.xpEarned, lesson.xpReward)

    const repeatCompletion = completeLessonActivity({
      activityId: microWriting.id,
      score: 95
    })
    assert.equal(repeatCompletion.lessonCompleted, true)
    assert.equal(repeatCompletion.xpEarned, 0)
  })

  it('updates spaced practice reviews with FSRS state and increments phoneme error occurrences', () => {
    const item = getPracticeItems()[0]
    assert.ok(item)

    const reviewed = updatePracticeReview({
      itemId: item.id,
      score: 88
    })
    assert.equal(reviewed.attemptsCount, 1)
    assert.equal(reviewed.lastScore, 88)
    assert.equal(reviewed.fsrsState, 'review')
    assert.equal(reviewed.fsrsReps, 1)
    assert.equal(reviewed.fsrsLapses, 0)
    assert.ok(reviewed.fsrsStability > 0)
    assert.ok(reviewed.fsrsDifficulty >= 1)
    assert.ok(reviewed.lastReviewedAt)
    assert.ok(reviewed.nextReviewAt)

    const lapsed = updatePracticeReview({
      itemId: item.id,
      score: 45
    })
    assert.equal(lapsed.attemptsCount, 2)
    assert.equal(lapsed.fsrsState, 'relearning')
    assert.equal(lapsed.fsrsReps, 2)
    assert.equal(lapsed.fsrsLapses, 1)
    assert.ok(lapsed.fsrsStability < reviewed.fsrsStability)

    const categoryStat = getStudyStats().categoryProgress.find(
      (cat) => cat.category === item.category
    )
    assert.ok(categoryStat)
    assert.ok(categoryStat.practicedItems >= 1)
    assert.ok(categoryStat.totalLapses >= 1)

    upsertPhonemeErrors([
      { word: 'Thought', expectedSound: '/θ/', userIssue: 'Substituted with /t/' },
      { word: 'thought', expectedSound: '/θ/', userIssue: 'Still dentalized' }
    ])

    const errors = getPhonemeErrors()
    assert.equal(errors.length, 1)
    assert.equal(errors[0]?.word, 'thought')
    assert.equal(errors[0]?.occurrences, 2)
  })

  it('produces a valid online SQLite backup file via sqlite.backup()', async () => {
    saveStudySession({ type: 'pomodoro', durationSeconds: 900, score: null })
    const tempDir = mkdtempSync(join(tmpdir(), 'english-checks-backup-test-'))
    const backupFile = join(tempDir, 'snapshot.db')

    try {
      await getSqliteInstance().backup(backupFile)
      const verifyDb = new Database(backupFile, { readonly: true, fileMustExist: true })
      try {
        assert.equal(verifyDb.pragma('quick_check', { simple: true }), 'ok')
        const row = verifyDb
          .prepare('SELECT COUNT(*) AS count FROM study_sessions')
          .get() as { count: number }
        assert.equal(row.count, 1)
      } finally {
        verifyDb.close()
      }
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it('saves a custom free phrase to the FSRS deck and deduplicates case-insensitively', () => {
    const first = saveCustomPracticePhrase({
      sentence: '  We should profile   this slow SQL query first. ',
      ipa: '/wiː ʃʊd ˈproʊfaɪl ðɪs sloʊ ˌɛs.kjuːˈɛl ˈkwɪri fɜːrst/',
      category: 'Backend & DB',
      promptPt: 'Devemos perfilar essa query SQL lenta primeiro.',
      contrastHint: 'Evite adicionar vogal extra antes de "slow" (/s/).',
      activityType: 'pronunciation'
    })

    assert.equal(first.alreadyExists, false)
    assert.equal(first.item.trackId, null)
    assert.equal(first.item.sentence, 'We should profile this slow SQL query first.')
    assert.equal(first.item.fsrsState, 'new')

    const duplicate = saveCustomPracticePhrase({
      sentence: 'we should profile this slow sql query first.',
      ipa: '/other/',
      category: 'Custom Phrase',
      activityType: 'pronunciation'
    })

    assert.equal(duplicate.alreadyExists, true)
    assert.equal(duplicate.item.id, first.item.id)
  })

  it('resolves (deletes) a phoneme error by ID and returns deleted status', () => {
    upsertPhonemeErrors([
      { word: 'Schedule', expectedSound: '/sk/', userIssue: 'Added epenthetic /i/.' }
    ])

    const errors = getPhonemeErrors()
    assert.equal(errors.length, 1)
    const targetId = errors[0]!.id

    assert.deepEqual(resolvePhonemeError({ id: targetId }), { deleted: true })
    assert.equal(getPhonemeErrors().length, 0)
    assert.deepEqual(resolvePhonemeError({ id: targetId }), { deleted: false })
  })

  it('deduplicates phoneme errors for the same word across different expectedSound and punctuation', () => {
    upsertPhonemeErrors([
      { word: 'Thought.', expectedSound: '/θ/', userIssue: 'Substituted with /t/.' },
      { word: 'thought', expectedSound: '/θɔːt/', userIssue: 'Vowel slightly tense.' }
    ])

    const errors = getPhonemeErrors()
    assert.equal(errors.length, 1)
    assert.equal(errors[0]?.word, 'thought')
    assert.equal(errors[0]?.occurrences, 2)
    assert.equal(errors[0]?.expectedSound, '/θɔːt/')
  })

  it('validates SQLite backups for required tables, foreign keys, and WAL staging', async () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'english-checks-backup-val-'))
    const validFile = join(tempDir, 'valid.db')
    const stagedFile = join(tempDir, 'staged.db')
    const incompleteFile = join(tempDir, 'incomplete.db')
    const brokenFkFile = join(tempDir, 'broken-fk.db')

    try {
      await getSqliteInstance().backup(validFile)
      assert.doesNotThrow(() => validateSqliteBackupFile(validFile, false))

      // Staging creates a valid self-contained snapshot
      await stageSqliteBackupSnapshot(validFile, stagedFile)
      assert.doesNotThrow(() => validateSqliteBackupFile(stagedFile, false))

      // Missing lesson_activity_attempts table must fail validation
      await getSqliteInstance().backup(incompleteFile)
      const incompleteDb = new Database(incompleteFile)
      try {
        incompleteDb.exec('DROP TABLE lesson_activity_attempts')
      } finally {
        incompleteDb.close()
      }
      assert.throws(
        () => validateSqliteBackupFile(incompleteFile, false),
        /lesson_activity_attempts/
      )

      // Foreign key violation must fail validation
      await getSqliteInstance().backup(brokenFkFile)
      const brokenFkDb = new Database(brokenFkFile)
      try {
        brokenFkDb.pragma('foreign_keys = OFF')
        brokenFkDb.exec(
          'UPDATE lessons SET track_id = 999999 WHERE id = (SELECT id FROM lessons LIMIT 1)'
        )
      } finally {
        brokenFkDb.close()
      }
      assert.throws(
        () => validateSqliteBackupFile(brokenFkFile, false),
        /foreign key/i
      )
    } finally {
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it('persists, deduplicates, lists, and deletes Phrasebook entries', () => {
    const first = savePhrasebookItem({
      phrase: '  Touch   base  ',
      ipa: '/tʌtʃ beɪs/',
      meaningPt: 'Fazer um alinhamento rápido',
      tag: 'Work Tech',
      source: 'writing_check'
    })
    assert.equal(first.alreadyExists, false)
    assert.equal(first.item.phrase, 'Touch base')
    assert.equal(first.item.tag, 'work_tech')

    const duplicate = savePhrasebookItem({
      phrase: 'touch base',
      tag: 'meetings',
      source: 'manual'
    })
    assert.equal(duplicate.alreadyExists, true)
    assert.equal(duplicate.item.id, first.item.id)

    const all = getSavedPhrases()
    assert.equal(all.length, 1)
    assert.equal(all[0]?.phrase, 'Touch base')

    assert.deepEqual(deleteSavedPhrase({ id: first.item.id }), { deleted: true })
    assert.equal(getSavedPhrases().length, 0)
    assert.deepEqual(deleteSavedPhrase({ id: first.item.id }), { deleted: false })
  })

  it('persists and lists listening diagnostics in descending chronological order and logs a study session', () => {
    const first = saveListeningDiagnostic({
      setId: 'daily-work-core',
      level: 'A2-B1',
      recognitionScore: 75,
      segmentationScore: 50,
      comprehensionScore: 50,
      speedScore: 45,
      overallScore: 55,
      primaryBottleneck: 'speed',
      speedOutcome: 'speed_bottleneck',
      durationSeconds: 180
    })

    const second = saveListeningDiagnostic({
      setId: 'meetings-connected-speech',
      level: 'B1-B2',
      recognitionScore: 90,
      segmentationScore: 85,
      comprehensionScore: 100,
      speedScore: 100,
      overallScore: 94,
      primaryBottleneck: 'balanced',
      speedOutcome: 'natural_ok',
      durationSeconds: 210
    })

    const records = getListeningDiagnostics()
    assert.equal(records.length, 2)
    assert.equal(records[0]?.id, second.id)
    assert.equal(records[0]?.primaryBottleneck, 'balanced')
    assert.equal(records[1]?.id, first.id)
    assert.equal(records[1]?.speedOutcome, 'speed_bottleneck')

    const stats = getStudyStats()
    assert.equal(stats.totalSessions, 2)
  })

  it('updates Phrasebook audio flashcard FSRS scheduling and recognition counters', () => {
    const created = savePhrasebookItem({
      phrase: 'got caught up',
      meaningPt: 'acabei ficando enrolado',
      tag: 'listening',
      source: 'dictation'
    })
    assert.equal(created.item.fsrsState, 'new')
    assert.equal(created.item.audioAttemptsCount, 0)
    assert.equal(created.item.audioCorrectCount, 0)

    const missed = reviewPhrasebookAudio({ id: created.item.id, rating: 1 })
    assert.equal(missed.fsrsState, 'learning')
    assert.equal(missed.audioAttemptsCount, 1)
    assert.equal(missed.audioCorrectCount, 0)
    assert.ok(missed.nextReviewAt)

    const recognized = reviewPhrasebookAudio({ id: created.item.id, rating: 4 })
    assert.equal(recognized.fsrsState, 'review')
    assert.equal(recognized.audioAttemptsCount, 2)
    assert.equal(recognized.audioCorrectCount, 1)
    assert.ok(recognized.fsrsStability >= missed.fsrsStability)
    assert.ok(recognized.fsrsDifficulty < missed.fsrsDifficulty)
    assert.ok(Date.parse(recognized.nextReviewAt!) > Date.parse(missed.nextReviewAt!))
  })

  it('seeds Listening Foundations (A1) track and persists listening_comprehension attempts', () => {
    const tracks = getLearningTracksProgress()
    const a1Track = tracks.find((track) => track.slug === 'listening-foundations-a1')
    assert.ok(a1Track, 'A1 Foundations track must be seeded')
    assert.equal(a1Track.level, 'A1')
    assert.equal(a1Track.totalLessons, 3)
    assert.equal(a1Track.totalItems, 8)

    const lessons = getTrackLessons({ trackId: a1Track.id })
    assert.equal(lessons.length, 3)

    const compActivity = lessons[0]?.activities.find(
      (activity) => activity.activityType === 'listening_comprehension'
    )
    assert.ok(compActivity, 'A1 lesson should include a listening_comprehension activity')

    const completed = completeLessonActivity({
      activityId: compActivity.id,
      score: 100,
      attempt: {
        type: 'listening_comprehension',
        selectedIndices: [0, 0],
        correctCount: 2,
        totalQuestions: 2
      }
    })
    assert.equal(completed.activity.completed, true)
    assert.equal(completed.activity.score, 100)
    assert.equal(completed.activity.attempts.length, 1)
    assert.equal(completed.activity.attempts[0]?.activityType, 'listening_comprehension')
  })
})
