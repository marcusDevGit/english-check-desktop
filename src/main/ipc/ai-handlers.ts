import {
  AnalyzePronunciationRequestSchema,
  CheckGrammarRequestSchema,
  EvaluateOpenQaRequestSchema,
  EvaluateRecallRequestSchema,
  ExplainDictationRequestSchema,
  GenerateCustomTrackRequestSchema,
  GenerateDrillsRequestSchema,
  GenerateGuidedListeningRequestSchema,
  GenerateListeningDiagnosticRequestSchema,
  IPC_CHANNELS,
  PreparePhraseRequestSchema,
  PrepareWordRequestSchema,
  RoleplayTurnRequestSchema,
  SummarizeRoleplayRequestSchema
} from '../../shared/ipc-contracts'
import {
  getLearningTracksProgress,
  getPhonemeErrors,
  insertCustomPracticeItems,
  saveStudySession,
  updatePracticeReview,
  upsertGeneratedCurriculumTracks,
  upsertPhonemeErrors
} from '../database/repository'
import {
  analyzePronunciation,
  checkWriting,
  evaluateActiveRecall,
  evaluateOpenQa,
  evaluateRoleplayTurn,
  explainDictationMistakes,
  generateCustomDrills,
  generateCustomTrackFromContent,
  generateGuidedListeningSession,
  generateListeningDiagnosticBattery,
  preparePhraseForPractice,
  prepareWordForPractice,
  summarizeRoleplaySession
} from '../services/ai-evaluator'
import { registerValidatedHandler } from './safe-handle'

export function registerAiHandlers(): void {
  registerValidatedHandler(
    IPC_CHANNELS.AUDIO_ANALYZE_PRONUNCIATION,
    AnalyzePronunciationRequestSchema,
    async (input) => {
      const result = await analyzePronunciation(input)
      const roundedScore = Math.round(result.overallScore)

      saveStudySession({
        type: 'pronunciation',
        durationSeconds: input.durationSeconds ?? 10,
        score: roundedScore
      })

      if (input.practiceItemId) {
        updatePracticeReview({
          itemId: input.practiceItemId,
          score: roundedScore
        })
      }

      if (result.flaggedPhonemes.length > 0) {
        upsertPhonemeErrors(result.flaggedPhonemes)
      }

      return result
    }
  )

  registerValidatedHandler(
    IPC_CHANNELS.WRITING_CHECK_GRAMMAR,
    CheckGrammarRequestSchema,
    async (input) => {
      const result = await checkWriting(input)
      saveStudySession({
        type: 'writing',
        durationSeconds: 60,
        score: Math.round(result.naturalnessScore)
      })
      return result
    }
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_EVALUATE_RECALL,
    EvaluateRecallRequestSchema,
    async (input) => {
      const result = await evaluateActiveRecall(input)
      const roundedScore = Math.round(result.score)

      saveStudySession({
        type: 'writing',
        durationSeconds: 30,
        score: roundedScore
      })

      if (input.practiceItemId) {
        updatePracticeReview({
          itemId: input.practiceItemId,
          score: roundedScore
        })
      }

      return result
    }
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_GENERATE_DRILLS,
    GenerateDrillsRequestSchema,
    async (input) => {
      const topErrors = getPhonemeErrors()
      const generated = await generateCustomDrills(topErrors, input.count)
      return insertCustomPracticeItems(generated)
    }
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_EVALUATE_OPEN_QA,
    EvaluateOpenQaRequestSchema,
    async (input) => {
      const result = await evaluateOpenQa(input)
      saveStudySession({
        type: 'pronunciation',
        durationSeconds: input.durationSeconds ?? 20,
        score: Math.round(result.score)
      })
      return result
    }
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_ROLEPLAY_TURN,
    RoleplayTurnRequestSchema,
    async (input) => evaluateRoleplayTurn(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_GENERATE_CUSTOM_TRACK,
    GenerateCustomTrackRequestSchema,
    async (input) => {
      const generatedTrack = await generateCustomTrackFromContent(input)
      upsertGeneratedCurriculumTracks([generatedTrack], 'custom_text')
      const created = getLearningTracksProgress().find(
        (track) => track.slug === generatedTrack.slug
      )
      if (!created) {
        throw new Error('Failed to load newly generated custom track.')
      }
      return created
    }
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_PREPARE_PHRASE,
    PreparePhraseRequestSchema,
    (input) => preparePhraseForPractice(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_PREPARE_WORD,
    PrepareWordRequestSchema,
    (input) => prepareWordForPractice(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_EXPLAIN_DICTATION,
    ExplainDictationRequestSchema,
    (input) => explainDictationMistakes(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_SUMMARIZE_ROLEPLAY,
    SummarizeRoleplayRequestSchema,
    async (input) => {
      const report = await summarizeRoleplaySession(input)
      saveStudySession({
        type: 'pronunciation',
        durationSeconds: Math.max(15, input.durationSeconds),
        score: Math.round(report.overallScore)
      })
      if (report.flaggedPhonemes.length > 0) {
        upsertPhonemeErrors(report.flaggedPhonemes)
      }
      return report
    }
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_GENERATE_GUIDED_LISTENING,
    GenerateGuidedListeningRequestSchema,
    (input) => generateGuidedListeningSession(input)
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_GENERATE_LISTENING_DIAGNOSTIC,
    GenerateListeningDiagnosticRequestSchema,
    (input) => generateListeningDiagnosticBattery(input)
  )
}
