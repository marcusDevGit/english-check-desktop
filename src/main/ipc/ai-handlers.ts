import { BrowserWindow, dialog } from 'electron'
import { readFile, stat } from 'node:fs/promises'
import { basename } from 'node:path'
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
  IMPORTABLE_AUDIO_EXTENSIONS,
  IPC_CHANNELS,
  ImportGuidedListeningAudioRequestSchema,
  MAX_AUDIO_PAYLOAD_BYTES,
  PreparePhraseRequestSchema,
  PrepareWordRequestSchema,
  RoleplayTurnRequestSchema,
  SummarizeRoleplayRequestSchema,
  resolveImportedAudioMimeType,
  type ImportGuidedListeningAudioResult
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
  createGuidedListeningFromAudio,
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
import { getAppLanguage } from '../services/settings-store'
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
    IPC_CHANNELS.AI_IMPORT_GUIDED_LISTENING_AUDIO,
    ImportGuidedListeningAudioRequestSchema,
    async (input): Promise<ImportGuidedListeningAudioResult> => {
      const language = getAppLanguage()
      const parentWindow = BrowserWindow.getFocusedWindow()
      const dialogOptions = {
        title:
          language === 'pt-BR'
            ? 'Importar clipe de áudio em inglês (máx. 10 MB)'
            : 'Import short English audio clip (max 10 MB)',
        properties: ['openFile' as const],
        filters: [
          {
            name: language === 'pt-BR' ? 'Áudio (MP3, WAV, M4A, OGG, WebM)' : 'Audio Files',
            extensions: [...IMPORTABLE_AUDIO_EXTENSIONS]
          }
        ]
      }
      const selection = parentWindow
        ? await dialog.showOpenDialog(parentWindow, dialogOptions)
        : await dialog.showOpenDialog(dialogOptions)

      if (selection.canceled || selection.filePaths.length === 0) {
        return { cancelled: true }
      }

      const filePath = selection.filePaths[0]!
      const mimeType = resolveImportedAudioMimeType(filePath)
      if (!mimeType) {
        throw new Error(
          language === 'pt-BR'
            ? 'Formato não suportado. Use um arquivo .mp3, .wav, .m4a, .ogg ou .webm.'
            : 'Unsupported format. Please select an .mp3, .wav, .m4a, .ogg, or .webm file.'
        )
      }

      const fileInfo = await stat(filePath)
      if (fileInfo.size <= 0) {
        throw new Error(
          language === 'pt-BR'
            ? 'O arquivo de áudio selecionado está vazio.'
            : 'The selected audio file is empty.'
        )
      }
      if (fileInfo.size > MAX_AUDIO_PAYLOAD_BYTES) {
        throw new Error(
          language === 'pt-BR'
            ? 'O arquivo excede o limite de 10 MB. Recorte um trecho curto de 15s a 90s para melhor análise.'
            : 'File exceeds the 10 MB limit. Use a short 15s–90s clip for best comprehension analysis.'
        )
      }

      const rawBuffer = await readFile(filePath)
      const audioBytes = new Uint8Array(
        rawBuffer.buffer,
        rawBuffer.byteOffset,
        rawBuffer.byteLength
      )
      const fileName = basename(filePath)
      const session = await createGuidedListeningFromAudio({
        audio: audioBytes,
        mimeType,
        fileName,
        level: input.level,
        topicHint: input.topicHint
      })

      return {
        cancelled: false,
        fileName,
        mimeType,
        audioBytes,
        session
      }
    }
  )

  registerValidatedHandler(
    IPC_CHANNELS.AI_GENERATE_LISTENING_DIAGNOSTIC,
    GenerateListeningDiagnosticRequestSchema,
    (input) => generateListeningDiagnosticBattery(input)
  )
}
