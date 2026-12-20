import { z } from 'zod'
import {
  FlaggedPhonemeSchema,
  RoleplayMessageSchema,
  type AnalyzePronunciationResponse,
  type CheckGrammarResponse,
  type EvaluateOpenQaResponse
} from './ai-response-contracts.ts'
import type { BackupActionResult, ExportBackupRequest } from './backup-contracts.ts'
import type {
  GenerateGuidedListeningRequest,
  GuidedListeningSession,
  ImportGuidedListeningAudioRequest,
  ImportGuidedListeningAudioResult
} from './guided-listening-contracts.ts'
import type {
  GenerateListeningDiagnosticRequest,
  ListeningDiagnosticRecord,
  ListeningDiagnosticSet,
  SaveListeningDiagnosticRequest
} from './listening-diagnostic-contracts.ts'
import { IPC_CHANNELS } from './ipc-channels.ts'
import {
  RoleplayActiveListeningMetricsSchema,
  RoleplayListeningCheckSchema,
  RoleplaySkillBreakdownSchema
} from './roleplay-utils.ts'
import { VoiceVariantSchema } from './seed-audio.ts'
import {
  CefrLevelSchema,
  TrackSourceTypeSchema,
  type CompleteLessonActivityRequest,
  type CompleteLessonActivityResponse,
  type GetTrackLessonsRequest,
  type LessonSummary
} from './tracks-contracts.ts'

export { IPC_CHANNELS }
export type { IpcChannel } from './ipc-channels.ts'
export * from './ai-response-contracts.ts'
export * from './backup-contracts.ts'
export * from './guided-listening-contracts.ts'
export * from './listening-analytics.ts'
export * from './listening-diagnostic-contracts.ts'
export * from './roleplay-utils.ts'
export * from './seed-audio.ts'
export * from './tracks-contracts.ts'

/**
 * Standard discriminated union returned by every IPC invoke handler.
 */
export type IpcResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string }

export const MAX_AUDIO_PAYLOAD_BYTES = 10 * 1024 * 1024

/**
 * Validates raw Uint8Array payloads across Chromium/Electron contextBridge realms.
 * Avoids `instanceof ArrayBuffer`, which can fail across isolated execution contexts.
 */
export const Uint8ArraySchema = z.custom<Uint8Array>(
  (value) =>
    value instanceof Uint8Array &&
    value.byteLength > 0 &&
    value.byteLength <= MAX_AUDIO_PAYLOAD_BYTES,
  {
    message: `Audio payload must be a non-empty Uint8Array up to ${MAX_AUDIO_PAYLOAD_BYTES} bytes.`
  }
)

export const AccentSchema = z.enum(['US', 'UK'])
export type Accent = z.infer<typeof AccentSchema>

export const AnalyzePronunciationRequestSchema = z.object({
  audio: Uint8ArraySchema,
  mimeType: z.string().trim().min(1),
  targetText: z.string().trim().min(1).max(1000),
  accent: AccentSchema,
  practiceItemId: z.number().int().positive().optional(),
  durationSeconds: z.number().int().nonnegative().optional()
})
export type AnalyzePronunciationRequest = z.infer<
  typeof AnalyzePronunciationRequestSchema
>

export const WritingContextSchema = z.enum([
  'email',
  'work_tech',
  'conversation',
  'academic'
])
export type WritingContext = z.infer<typeof WritingContextSchema>

export const CheckGrammarRequestSchema = z.object({
  text: z.string().trim().min(1).max(5000),
  context: WritingContextSchema.default('work_tech')
})
export type CheckGrammarRequest = z.infer<typeof CheckGrammarRequestSchema>

export const EvaluateRecallRequestSchema = z.object({
  promptPt: z.string().trim().min(1).max(1000),
  expectedEnglish: z.string().trim().min(1).max(1000),
  userAnswer: z.string().trim().min(1).max(1500),
  practiceItemId: z.number().int().positive().optional()
})
export type EvaluateRecallRequest = z.infer<typeof EvaluateRecallRequestSchema>

export const EvaluateRecallResponseSchema = z.object({
  score: z.number().min(0).max(100),
  isMeaningAccurate: z.boolean(),
  feedback: z.string(),
  betterPhrasing: z.string(),
  grammarNote: z.string()
})
export type EvaluateRecallResponse = z.infer<typeof EvaluateRecallResponseSchema>

export const EvaluateOpenQaRequestSchema = z.object({
  audio: Uint8ArraySchema,
  mimeType: z.string().trim().min(1),
  question: z.string().trim().min(1).max(600),
  expectedTopics: z.array(z.string().trim().min(1)).min(1).max(6),
  level: CefrLevelSchema,
  durationSeconds: z.number().int().nonnegative().optional()
})
export type EvaluateOpenQaRequest = z.infer<typeof EvaluateOpenQaRequestSchema>

export const RoleplayTurnRequestSchema = z
  .object({
    persona: z.string().trim().min(1).max(300),
    scenario: z.string().trim().min(1).max(800),
    objectives: z.array(z.string().trim().min(1)).min(1).max(5),
    history: z.array(RoleplayMessageSchema).min(1).max(16),
    userMessage: z.string().trim().max(1500).optional(),
    audio: Uint8ArraySchema.optional(),
    mimeType: z.string().trim().min(1).optional(),
    activeListeningMode: z.boolean().optional()
  })
  .refine(
    (value) =>
      Boolean(
        (value.userMessage && value.userMessage.trim().length > 0) ||
          (value.audio && value.mimeType)
      ),
    { message: 'Provide either a text message or an audio recording.' }
  )
export type RoleplayTurnRequest = z.infer<typeof RoleplayTurnRequestSchema>

export const RoleplayTurnResponseSchema = z.object({
  userTranscript: z.string(),
  assistantReply: z.string(),
  achievedObjectives: z.array(z.string()),
  turnFeedback: z.string(),
  suggestedScore: z.number().min(0).max(100),
  listeningCheck: RoleplayListeningCheckSchema.nullable().optional()
})
export type RoleplayTurnResponse = z.infer<typeof RoleplayTurnResponseSchema>

export const SummarizeRoleplayRequestSchema = z.object({
  persona: z.string().trim().min(1).max(300),
  scenario: z.string().trim().min(1).max(800),
  objectives: z.array(z.string().trim().min(1)).min(1).max(5),
  achievedObjectives: z.array(z.string()).max(5).default([]),
  history: z.array(RoleplayMessageSchema).min(2).max(30),
  durationSeconds: z.number().int().nonnegative().default(60),
  activeListeningMetrics: RoleplayActiveListeningMetricsSchema.optional()
})
export type SummarizeRoleplayRequest = z.infer<
  typeof SummarizeRoleplayRequestSchema
>

export const SummarizeRoleplayResponseSchema = z.object({
  overallScore: z.number().min(0).max(100),
  summaryPt: z.string().min(1),
  skills: RoleplaySkillBreakdownSchema,
  naturalExpressions: z
    .array(
      z.object({
        phrase: z.string().min(1),
        notePt: z.string().min(1)
      })
    )
    .max(5),
  grammarHighlights: z
    .array(
      z.object({
        original: z.string().min(1),
        improved: z.string().min(1),
        tipPt: z.string().min(1)
      })
    )
    .max(4),
  flaggedPhonemes: z.array(FlaggedPhonemeSchema).max(5).default([])
})
export type SummarizeRoleplayResponse = z.infer<
  typeof SummarizeRoleplayResponseSchema
>

export const GenerateCustomTrackRequestSchema = z.object({
  titleHint: z.string().trim().max(120).optional(),
  level: CefrLevelSchema,
  sourceText: z.string().trim().min(80).max(12000)
})
export type GenerateCustomTrackRequest = z.infer<
  typeof GenerateCustomTrackRequestSchema
>

export const GenerateDrillsRequestSchema = z.object({
  count: z.number().int().min(1).max(5).default(3)
})
export type GenerateDrillsRequest = z.infer<typeof GenerateDrillsRequestSchema>

export const GeneratedDrillsPayloadSchema = z.object({
  drills: z
    .array(
      z.object({
        sentence: z.string().trim().min(5).max(300),
        ipa: z.string().trim().min(3).max(400),
        category: z.string().trim().min(2).max(60),
        promptPt: z.string().trim().min(3).max(300),
        contrastHint: z.string().trim().min(3).max(300),
        activityType: z.enum(['pronunciation', 'minimal_pair'])
      })
    )
    .min(1)
    .max(5)
})

export const SessionTypeSchema = z.enum(['pronunciation', 'writing', 'pomodoro'])
export type SessionType = z.infer<typeof SessionTypeSchema>

export const SaveSessionRequestSchema = z.object({
  type: SessionTypeSchema,
  durationSeconds: z.number().int().nonnegative(),
  score: z.number().min(0).max(100).nullable()
})
export type SaveSessionRequest = z.infer<typeof SaveSessionRequestSchema>

export const StudySessionSchema = z.object({
  id: z.number().int(),
  type: SessionTypeSchema,
  durationSeconds: z.number().int(),
  score: z.number().nullable(),
  createdAt: z.string()
})
export type StudySession = z.infer<typeof StudySessionSchema>

export const FsrsStateSchema = z.enum(['new', 'learning', 'review', 'relearning'])
export type FsrsState = z.infer<typeof FsrsStateSchema>

export const DailyStudyPointSchema = z.object({
  date: z.string(),
  focusMinutes: z.number().nonnegative(),
  sessionsCount: z.number().int().nonnegative(),
  averageScore: z.number().min(0).max(100).nullable()
})
export type DailyStudyPoint = z.infer<typeof DailyStudyPointSchema>

export const PhonemeCategoryStatsSchema = z.object({
  category: z.string(),
  totalItems: z.number().int().nonnegative(),
  practicedItems: z.number().int().nonnegative(),
  masteredItems: z.number().int().nonnegative(),
  dueItems: z.number().int().nonnegative(),
  averageScore: z.number().min(0).max(100).nullable(),
  averageStabilityDays: z.number().nonnegative(),
  totalLapses: z.number().int().nonnegative()
})
export type PhonemeCategoryStats = z.infer<typeof PhonemeCategoryStatsSchema>

export const StudyStatsSchema = z.object({
  currentStreakDays: z.number().int().nonnegative(),
  totalFocusMinutes: z.number().nonnegative(),
  todayFocusMinutes: z.number().nonnegative(),
  todayPomodoroCount: z.number().int().nonnegative(),
  averageScore: z.number().min(0).max(100),
  totalSessions: z.number().int().nonnegative(),
  recentSessions: z.array(StudySessionSchema),
  dailyHistory: z.array(DailyStudyPointSchema),
  categoryProgress: z.array(PhonemeCategoryStatsSchema)
})
export type StudyStats = z.infer<typeof StudyStatsSchema>

export const ActivityTypeSchema = z.enum([
  'pronunciation',
  'minimal_pair',
  'active_recall',
  'shadowing'
])
export type ActivityType = z.infer<typeof ActivityTypeSchema>

export const TrackLevelSchema = CefrLevelSchema
export type TrackLevel = z.infer<typeof TrackLevelSchema>

export const LearningTrackProgressSchema = z.object({
  id: z.number().int(),
  slug: z.string(),
  titlePt: z.string(),
  titleEn: z.string(),
  descriptionPt: z.string(),
  descriptionEn: z.string(),
  level: TrackLevelSchema,
  category: z.string(),
  sourceType: TrackSourceTypeSchema,
  orderIndex: z.number().int(),
  totalItems: z.number().int(),
  completedItems: z.number().int(),
  nextItemId: z.number().int().nullable(),
  totalLessons: z.number().int().nonnegative(),
  completedLessons: z.number().int().nonnegative(),
  totalXp: z.number().int().nonnegative(),
  earnedXp: z.number().int().nonnegative()
})
export type LearningTrackProgress = z.infer<typeof LearningTrackProgressSchema>

export const PracticeItemSchema = z.object({
  id: z.number().int(),
  trackId: z.number().int().nullable(),
  activityType: ActivityTypeSchema,
  sentence: z.string(),
  ipa: z.string(),
  category: z.string(),
  promptPt: z.string().nullable(),
  contrastHint: z.string().nullable(),
  orderIndex: z.number().int(),
  attemptsCount: z.number().int(),
  lastScore: z.number().nullable(),
  nextReviewAt: z.string().nullable(),
  fsrsState: FsrsStateSchema,
  fsrsStability: z.number().nonnegative(),
  fsrsDifficulty: z.number().nonnegative(),
  fsrsReps: z.number().int().nonnegative(),
  fsrsLapses: z.number().int().nonnegative(),
  lastReviewedAt: z.string().nullable()
})
export type PracticeItem = z.infer<typeof PracticeItemSchema>

export const UpdatePracticeReviewRequestSchema = z.object({
  itemId: z.number().int().positive(),
  score: z.number().min(0).max(100),
  nextReviewAt: z.string().optional()
})
export type UpdatePracticeReviewRequest = z.infer<
  typeof UpdatePracticeReviewRequestSchema
>

export const PhonemeErrorSchema = z.object({
  id: z.number().int(),
  word: z.string(),
  expectedSound: z.string(),
  userIssue: z.string(),
  occurrences: z.number().int(),
  updatedAt: z.string()
})
export type PhonemeError = z.infer<typeof PhonemeErrorSchema>

export const ResolvePhonemeErrorRequestSchema = z.object({
  id: z.number().int().positive()
})
export type ResolvePhonemeErrorRequest = z.infer<
  typeof ResolvePhonemeErrorRequestSchema
>

export const PhrasebookSourceSchema = z.enum([
  'manual',
  'writing_check',
  'cheat_sheet',
  'phrase_mode',
  'word_mode',
  'dictation'
])
export type PhrasebookSource = z.infer<typeof PhrasebookSourceSchema>

export const SavedPhraseSchema = z.object({
  id: z.number().int(),
  phrase: z.string(),
  ipa: z.string().nullable(),
  meaningPt: z.string().nullable(),
  tag: z.string(),
  source: PhrasebookSourceSchema,
  createdAt: z.string(),
  audioAttemptsCount: z.number().int().nonnegative().default(0),
  audioCorrectCount: z.number().int().nonnegative().default(0),
  nextReviewAt: z.string().nullable().default(null),
  fsrsState: FsrsStateSchema.default('new'),
  fsrsStability: z.number().nonnegative().default(0),
  fsrsDifficulty: z.number().nonnegative().default(0),
  fsrsReps: z.number().int().nonnegative().default(0),
  fsrsLapses: z.number().int().nonnegative().default(0),
  lastReviewedAt: z.string().nullable().default(null)
})
export type SavedPhrase = z.infer<typeof SavedPhraseSchema>

export const AudioFlashcardRatingSchema = z.union([
  z.literal(1),
  z.literal(2),
  z.literal(3),
  z.literal(4)
])
export type AudioFlashcardRating = z.infer<typeof AudioFlashcardRatingSchema>

export const ReviewPhrasebookAudioRequestSchema = z.object({
  id: z.number().int().positive(),
  rating: AudioFlashcardRatingSchema
})
export type ReviewPhrasebookAudioRequest = z.infer<
  typeof ReviewPhrasebookAudioRequestSchema
>

export const SavePhrasebookItemRequestSchema = z.object({
  phrase: z.string().trim().min(1, 'Phrase is required').max(300),
  ipa: z.string().trim().max(400).nullable().optional(),
  meaningPt: z.string().trim().max(300).nullable().optional(),
  tag: z.string().trim().min(1).max(40).default('general'),
  source: PhrasebookSourceSchema.default('manual')
})
export type SavePhrasebookItemRequest = z.infer<
  typeof SavePhrasebookItemRequestSchema
>

export const SavePhrasebookItemResponseSchema = z.object({
  item: SavedPhraseSchema,
  alreadyExists: z.boolean()
})
export type SavePhrasebookItemResponse = z.infer<
  typeof SavePhrasebookItemResponseSchema
>

export const DeleteSavedPhraseRequestSchema = z.object({
  id: z.number().int().positive()
})
export type DeleteSavedPhraseRequest = z.infer<
  typeof DeleteSavedPhraseRequestSchema
>

export const ExportPhrasebookAnkiRequestSchema = z.object({
  tag: z.string().trim().max(40).optional()
})
export type ExportPhrasebookAnkiRequest = z.infer<
  typeof ExportPhrasebookAnkiRequestSchema
>

export const ExportPhrasebookAnkiResultSchema = z.object({
  cancelled: z.boolean(),
  filePath: z.string().nullable(),
  exportedCount: z.number().int().nonnegative()
})
export type ExportPhrasebookAnkiResult = z.infer<
  typeof ExportPhrasebookAnkiResultSchema
>

export const PomodoroModeSchema = z.enum(['focus', 'short_break', 'long_break'])
export type PomodoroMode = z.infer<typeof PomodoroModeSchema>

export const DEFAULT_POMODORO_CONFIG = {
  focusMinutes: 25,
  shortBreakMinutes: 5,
  longBreakMinutes: 15,
  cyclesUntilLongBreak: 4,
  dailyGoalMinutes: 50
} as const

export const PomodoroConfigSchema = z.object({
  focusMinutes: z.number().int().min(5).max(90),
  shortBreakMinutes: z.number().int().min(1).max(30),
  longBreakMinutes: z.number().int().min(5).max(60),
  cyclesUntilLongBreak: z.number().int().min(2).max(8),
  dailyGoalMinutes: z.number().int().min(10).max(360)
})
export type PomodoroConfig = z.infer<typeof PomodoroConfigSchema>

export const PomodoroStateSchema = z.object({
  mode: PomodoroModeSchema,
  status: z.enum(['idle', 'running', 'paused']),
  remainingSeconds: z.number().int().nonnegative(),
  totalSeconds: z.number().int().positive(),
  completedFocusCycles: z.number().int().nonnegative(),
  config: PomodoroConfigSchema
})
export type PomodoroState = z.infer<typeof PomodoroStateSchema>

export const AppLanguageSchema = z.enum(['pt-BR', 'en'])
export type AppLanguage = z.infer<typeof AppLanguageSchema>

export const GEMINI_MODEL_PRESETS = ['gemini-3.8-flash'] as const

export const DEFAULT_GEMINI_MODEL = 'gemini-3.8-flash'
export const DEFAULT_GEMINI_FALLBACK_MODEL: string | null = null

export const GeminiModelInfoSchema = z.object({
  id: z.string().trim().min(1),
  displayName: z.string().trim().min(1)
})
export type GeminiModelInfo = z.infer<typeof GeminiModelInfoSchema>

export const GeminiModelIdSchema = z
  .string()
  .trim()
  .min(3, 'Model ID is too short')
  .max(80, 'Model ID is too long')
  .regex(/^[a-zA-Z0-9._-]+$/, 'Model ID contains invalid characters')

export const SettingsStatusSchema = z.object({
  appVersion: z.string().min(1),
  hasApiKey: z.boolean(),
  source: z.enum(['safeStorage', 'env', 'none']),
  model: z.string(),
  fallbackModel: z.string().nullable(),
  modelSource: z.enum(['preferences', 'env', 'default']),
  safeStorageAvailable: z.boolean(),
  language: AppLanguageSchema,
  pomodoroConfig: PomodoroConfigSchema
})
export type SettingsStatus = z.infer<typeof SettingsStatusSchema>

export const SaveApiKeyRequestSchema = z.object({
  apiKey: z.string().trim().min(10, 'API key is too short').max(256)
})
export type SaveApiKeyRequest = z.infer<typeof SaveApiKeyRequestSchema>

export const SaveLanguageRequestSchema = z.object({
  language: AppLanguageSchema
})
export type SaveLanguageRequest = z.infer<typeof SaveLanguageRequestSchema>

export const SaveAiSettingsRequestSchema = z.object({
  model: GeminiModelIdSchema,
  fallbackModel: GeminiModelIdSchema.nullable()
})
export type SaveAiSettingsRequest = z.infer<typeof SaveAiSettingsRequestSchema>

export const GetOfflineAudioRequestSchema = z.object({
  text: z.string().trim().min(1).max(1000),
  accent: AccentSchema,
  voiceVariant: VoiceVariantSchema.optional()
})
export type GetOfflineAudioRequest = z.infer<typeof GetOfflineAudioRequestSchema>

export const HasSeedAudioRequestSchema = z.object({
  text: z.string().trim().min(1).max(1000)
})
export type HasSeedAudioRequest = z.infer<typeof HasSeedAudioRequestSchema>

export const PreparePhraseRequestSchema = z.object({
  sentence: z.string().trim().min(2, 'Phrase is too short').max(280, 'Phrase is too long'),
  customContextPt: z.string().trim().max(240).optional()
})
export type PreparePhraseRequest = z.infer<typeof PreparePhraseRequestSchema>

export const PreparePhraseResponseSchema = z.object({
  sentence: z.string().min(1),
  ipa: z.string().min(1),
  promptPt: z.string().min(1),
  contrastHint: z.string().min(1),
  category: z.string().min(1)
})
export type PreparePhraseResponse = z.infer<typeof PreparePhraseResponseSchema>

export const PrepareWordRequestSchema = z.object({
  word: z.string().trim().min(1, 'Word is required').max(60, 'Word is too long'),
  customContextPt: z.string().trim().max(180).optional()
})
export type PrepareWordRequest = z.infer<typeof PrepareWordRequestSchema>

export const PrepareWordResponseSchema = z.object({
  word: z.string().min(1),
  ipa: z.string().min(1),
  syllables: z.string().min(1),
  partOfSpeech: z.string().min(1),
  meaningPt: z.string().min(1),
  pronunciationTip: z.string().min(1),
  exampleSentence: z.string().min(1),
  exampleIpa: z.string().min(1),
  exampleTranslationPt: z.string().min(1),
  category: z.string().min(1)
})
export type PrepareWordResponse = z.infer<typeof PrepareWordResponseSchema>

export const DictationErrorCauseSchema = z.enum([
  'unknown_word',
  'auditory_recognition',
  'segmentation',
  'meaning_comprehension'
])
export type DictationErrorCause = z.infer<typeof DictationErrorCauseSchema>

export const ExplainDictationRequestSchema = z.object({
  expectedSentence: z.string().trim().min(2).max(400),
  userTranscript: z.string().trim().min(1).max(500),
  missingWords: z.array(z.string().trim().min(1)).max(30).default([]),
  wrongWords: z.array(z.string().trim().min(1)).max(30).default([]),
  errorCause: DictationErrorCauseSchema.optional()
})
export type ExplainDictationRequest = z.infer<typeof ExplainDictationRequestSchema>

export const ExplainDictationResponseSchema = z.object({
  explanationPt: z.string().min(1),
  listeningTipPt: z.string().min(1)
})
export type ExplainDictationResponse = z.infer<typeof ExplainDictationResponseSchema>

export const SaveCustomPhraseRequestSchema = z.object({
  sentence: z.string().trim().min(2).max(280),
  ipa: z.string().trim().min(1).max(400),
  category: z.string().trim().min(1).max(60).default('Custom Phrase'),
  promptPt: z.string().trim().max(240).nullable().optional(),
  contrastHint: z.string().trim().max(320).nullable().optional(),
  activityType: ActivityTypeSchema.default('pronunciation')
})
export type SaveCustomPhraseRequest = z.infer<typeof SaveCustomPhraseRequestSchema>

export const SaveCustomPhraseResponseSchema = z.object({
  item: PracticeItemSchema,
  alreadyExists: z.boolean()
})
export type SaveCustomPhraseResponse = z.infer<typeof SaveCustomPhraseResponseSchema>

export const OfflineAudioClipSchema = z.object({
  key: z.string().min(1),
  bytes: Uint8ArraySchema,
  mimeType: z.string().min(1),
  voiceLabel: z.string().min(1)
})
export type OfflineAudioClip = z.infer<typeof OfflineAudioClipSchema>

export const TtsCacheStatsSchema = z.object({
  clipCount: z.number().int().min(0),
  totalBytes: z.number().int().min(0)
})
export type TtsCacheStats = z.infer<typeof TtsCacheStatsSchema>

export const UpdateLifecycleStateSchema = z.enum([
  'idle',
  'checking',
  'available',
  'not-available',
  'downloading',
  'downloaded',
  'unsupported-dev',
  'error'
])
export type UpdateLifecycleState = z.infer<typeof UpdateLifecycleStateSchema>

export const UpdateStatusSchema = z.object({
  state: UpdateLifecycleStateSchema,
  currentVersion: z.string().min(1),
  availableVersion: z.string().nullable(),
  releaseNotes: z.string().nullable(),
  downloadPercent: z.number().min(0).max(100).nullable(),
  errorMessage: z.string().nullable(),
  checkedAt: z.string().nullable()
})
export type UpdateStatus = z.infer<typeof UpdateStatusSchema>

/**
 * Typed bridge exposed on `window.englishChecks` via Electron contextBridge.
 */
export interface EnglishChecksApi {
  analyzePronunciation: (
    payload: AnalyzePronunciationRequest
  ) => Promise<IpcResult<AnalyzePronunciationResponse>>
  checkGrammar: (
    payload: CheckGrammarRequest
  ) => Promise<IpcResult<CheckGrammarResponse>>
  evaluateRecall: (
    payload: EvaluateRecallRequest
  ) => Promise<IpcResult<EvaluateRecallResponse>>
  evaluateOpenQa: (
    payload: EvaluateOpenQaRequest
  ) => Promise<IpcResult<EvaluateOpenQaResponse>>
  evaluateRoleplayTurn: (
    payload: RoleplayTurnRequest
  ) => Promise<IpcResult<RoleplayTurnResponse>>
  summarizeRoleplay: (
    payload: SummarizeRoleplayRequest
  ) => Promise<IpcResult<SummarizeRoleplayResponse>>
  generateGuidedListening: (
    payload: GenerateGuidedListeningRequest
  ) => Promise<IpcResult<GuidedListeningSession>>
  importGuidedListeningAudio: (
    payload?: ImportGuidedListeningAudioRequest
  ) => Promise<IpcResult<ImportGuidedListeningAudioResult>>
  generateListeningDiagnostic: (
    payload: GenerateListeningDiagnosticRequest
  ) => Promise<IpcResult<ListeningDiagnosticSet>>
  generateCustomTrack: (
    payload: GenerateCustomTrackRequest
  ) => Promise<IpcResult<LearningTrackProgress>>
    generateCustomDrills: (
    payload?: GenerateDrillsRequest
  ) => Promise<IpcResult<PracticeItem[]>>
  preparePhrase: (
    payload: PreparePhraseRequest
  ) => Promise<IpcResult<PreparePhraseResponse>>
  prepareWord: (
    payload: PrepareWordRequest
  ) => Promise<IpcResult<PrepareWordResponse>>
  explainDictation: (
    payload: ExplainDictationRequest
  ) => Promise<IpcResult<ExplainDictationResponse>>
  getStats: () => Promise<IpcResult<StudyStats>>
  saveSession: (
    payload: SaveSessionRequest
  ) => Promise<IpcResult<StudySession>>
  getTracks: () => Promise<IpcResult<LearningTrackProgress[]>>
  getTrackLessons: (
    payload: GetTrackLessonsRequest
  ) => Promise<IpcResult<LessonSummary[]>>
  completeLessonActivity: (
    payload: CompleteLessonActivityRequest
  ) => Promise<IpcResult<CompleteLessonActivityResponse>>
  getPracticeItems: () => Promise<IpcResult<PracticeItem[]>>
  saveCustomPhrase: (
    payload: SaveCustomPhraseRequest
  ) => Promise<IpcResult<SaveCustomPhraseResponse>>
  updatePracticeReview: (
    payload: UpdatePracticeReviewRequest
  ) => Promise<IpcResult<PracticeItem>>
  getPhonemeErrors: () => Promise<IpcResult<PhonemeError[]>>
  resolvePhonemeError: (
    payload: ResolvePhonemeErrorRequest
  ) => Promise<IpcResult<{ deleted: boolean }>>
  getSavedPhrases: () => Promise<IpcResult<SavedPhrase[]>>
  savePhrasebookItem: (
    payload: SavePhrasebookItemRequest
  ) => Promise<IpcResult<SavePhrasebookItemResponse>>
  deleteSavedPhrase: (
    payload: DeleteSavedPhraseRequest
  ) => Promise<IpcResult<{ deleted: boolean }>>
  exportPhrasebookAnki: (
    payload?: ExportPhrasebookAnkiRequest
  ) => Promise<IpcResult<ExportPhrasebookAnkiResult>>
  reviewPhrasebookAudio: (
    payload: ReviewPhrasebookAudioRequest
  ) => Promise<IpcResult<SavedPhrase>>
  getListeningDiagnostics: () => Promise<IpcResult<ListeningDiagnosticRecord[]>>
  saveListeningDiagnostic: (
    payload: SaveListeningDiagnosticRequest
  ) => Promise<IpcResult<ListeningDiagnosticRecord>>
  exportDatabaseBackup: (
    payload: ExportBackupRequest
  ) => Promise<IpcResult<BackupActionResult>>
  restoreDatabaseBackup: () => Promise<IpcResult<BackupActionResult>>
  toggleQuickCheck: () => Promise<IpcResult<{ visible: boolean }>>
  hideQuickCheck: () => Promise<IpcResult<void>>
  minimizeWindow: () => Promise<IpcResult<void>>
  toggleMaximizeWindow: () => Promise<IpcResult<{ maximized: boolean }>>
  closeWindow: () => Promise<IpcResult<void>>
  isWindowMaximized: () => Promise<IpcResult<{ maximized: boolean }>>
  getPomodoroState: () => Promise<IpcResult<PomodoroState>>
  startPomodoro: () => Promise<IpcResult<PomodoroState>>
  pausePomodoro: () => Promise<IpcResult<PomodoroState>>
  resetPomodoro: () => Promise<IpcResult<PomodoroState>>
  updatePomodoroConfig: (payload: PomodoroConfig) => Promise<IpcResult<PomodoroState>>
  onPomodoroTick: (callback: (state: PomodoroState) => void) => () => void
  getSettingsStatus: () => Promise<IpcResult<SettingsStatus>>
  saveApiKey: (payload: SaveApiKeyRequest) => Promise<IpcResult<SettingsStatus>>
  clearApiKey: () => Promise<IpcResult<SettingsStatus>>
  saveLanguage: (payload: SaveLanguageRequest) => Promise<IpcResult<SettingsStatus>>
  saveAiSettings: (payload: SaveAiSettingsRequest) => Promise<IpcResult<SettingsStatus>>
  listGeminiModels: () => Promise<IpcResult<GeminiModelInfo[]>>
  onSettingsUpdated: (callback: (status: SettingsStatus) => void) => () => void
  getOfflineAudio: (
    payload: GetOfflineAudioRequest
  ) => Promise<IpcResult<OfflineAudioClip | null>>
  hasUkSeedAudio: (
    payload: HasSeedAudioRequest
  ) => Promise<IpcResult<boolean>>
  getTtsCacheStats: () => Promise<IpcResult<TtsCacheStats>>
  clearTtsCache: () => Promise<IpcResult<TtsCacheStats>>
  getUpdateStatus: () => Promise<IpcResult<UpdateStatus>>
  checkForUpdates: () => Promise<IpcResult<UpdateStatus>>
  downloadUpdate: () => Promise<IpcResult<UpdateStatus>>
  installUpdateAndRestart: () => Promise<IpcResult<void>>
  onUpdateStatusChanged: (callback: (status: UpdateStatus) => void) => () => void
}
