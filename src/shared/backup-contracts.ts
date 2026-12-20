import { z } from 'zod'

export const BackupFormatSchema = z.enum(['db', 'json'])
export type BackupFormat = z.infer<typeof BackupFormatSchema>

export const ExportBackupRequestSchema = z.object({
  format: BackupFormatSchema
})
export type ExportBackupRequest = z.infer<typeof ExportBackupRequestSchema>

export const BackupActionResultSchema = z.object({
  cancelled: z.boolean(),
  format: BackupFormatSchema.nullable(),
  filePath: z.string().nullable(),
  recordCount: z.number().int().nonnegative()
})
export type BackupActionResult = z.infer<typeof BackupActionResultSchema>

const LessonActivityTypeValues = [
  'shadowing',
  'listening_repeat',
  'listening_comprehension',
  'open_qa',
  'micro_writing',
  'roleplay'
] as const

export const DatabaseBackupPayloadSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string().min(1),
  tables: z.object({
    studySessions: z.array(
      z.object({
        id: z.number().int(),
        type: z.enum(['pronunciation', 'writing', 'pomodoro']),
        durationSeconds: z.number().int().nonnegative(),
        score: z.number().int().nullable(),
        createdAt: z.string()
      })
    ),
    learningTracks: z.array(
      z.object({
        id: z.number().int(),
        slug: z.string(),
        titlePt: z.string(),
        titleEn: z.string(),
        descriptionPt: z.string(),
        descriptionEn: z.string(),
        level: z.enum(['A1', 'A2', 'B1', 'B2', 'C1']),
        category: z.string(),
        sourceType: z.enum(['seed', 'custom_text']),
        orderIndex: z.number().int()
      })
    ),
    lessons: z.array(
      z.object({
        id: z.number().int(),
        trackId: z.number().int(),
        slug: z.string(),
        titlePt: z.string(),
        titleEn: z.string(),
        xpReward: z.number().int(),
        cheatSheetJson: z.string(),
        orderIndex: z.number().int(),
        bestScore: z.number().int().nullable(),
        completedAt: z.string().nullable()
      })
    ),
    lessonActivities: z.array(
      z.object({
        id: z.number().int(),
        lessonId: z.number().int(),
        stepOrder: z.number().int(),
        activityType: z.enum(LessonActivityTypeValues),
        payloadJson: z.string(),
        completed: z.boolean(),
        score: z.number().int().nullable(),
        updatedAt: z.string().nullable()
      })
    ),
    lessonActivityAttempts: z.array(
      z.object({
        id: z.number().int(),
        activityId: z.number().int(),
        activityType: z.enum(LessonActivityTypeValues),
        payloadJson: z.string(),
        score: z.number().int(),
        createdAt: z.string()
      })
    ),
    practiceItems: z.array(
      z.object({
        id: z.number().int(),
        trackId: z.number().int().nullable(),
        activityType: z.enum(['pronunciation', 'minimal_pair', 'active_recall', 'shadowing']),
        sentence: z.string(),
        ipa: z.string(),
        category: z.string(),
        promptPt: z.string().nullable(),
        contrastHint: z.string().nullable(),
        orderIndex: z.number().int(),
        attemptsCount: z.number().int(),
        lastScore: z.number().int().nullable(),
        nextReviewAt: z.string().nullable(),
        fsrsState: z.enum(['new', 'learning', 'review', 'relearning']).default('new'),
        fsrsStability: z.number().nonnegative().default(0),
        fsrsDifficulty: z.number().nonnegative().default(0),
        fsrsReps: z.number().int().nonnegative().default(0),
        fsrsLapses: z.number().int().nonnegative().default(0),
        lastReviewedAt: z.string().nullable().default(null)
      })
    ),
    phonemeErrors: z.array(
      z.object({
        id: z.number().int(),
        word: z.string(),
        expectedSound: z.string(),
        userIssue: z.string(),
        occurrences: z.number().int(),
        updatedAt: z.string()
      })
    ),
    savedPhrases: z
      .array(
        z.object({
          id: z.number().int(),
          phrase: z.string(),
          normalizedPhrase: z.string(),
          ipa: z.string().nullable(),
          meaningPt: z.string().nullable(),
          tag: z.string(),
          source: z.enum([
            'manual',
            'writing_check',
            'cheat_sheet',
            'phrase_mode',
            'word_mode',
            'dictation'
          ]),
          createdAt: z.string(),
          audioAttemptsCount: z.number().int().nonnegative().default(0),
          audioCorrectCount: z.number().int().nonnegative().default(0),
          nextReviewAt: z.string().nullable().default(null),
          fsrsState: z.enum(['new', 'learning', 'review', 'relearning']).default('new'),
          fsrsStability: z.number().nonnegative().default(0),
          fsrsDifficulty: z.number().nonnegative().default(0),
          fsrsReps: z.number().int().nonnegative().default(0),
          fsrsLapses: z.number().int().nonnegative().default(0),
          lastReviewedAt: z.string().nullable().default(null)
        })
      )
      .default([]),
    listeningDiagnostics: z
      .array(
        z.object({
          id: z.number().int(),
          setId: z.string(),
          level: z.enum(['A2-B1', 'B1-B2']),
          recognitionScore: z.number().int().min(0).max(100),
          segmentationScore: z.number().int().min(0).max(100),
          comprehensionScore: z.number().int().min(0).max(100),
          speedScore: z.number().int().min(0).max(100),
          overallScore: z.number().int().min(0).max(100),
          primaryBottleneck: z.enum([
            'recognition',
            'segmentation',
            'comprehension',
            'speed',
            'balanced'
          ]),
          speedOutcome: z.enum(['natural_ok', 'speed_bottleneck', 'missed_both']),
          createdAt: z.string()
        })
      )
      .default([])
  })
})
export type DatabaseBackupPayload = z.infer<typeof DatabaseBackupPayloadSchema>
