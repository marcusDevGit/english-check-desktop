import { z } from 'zod'
import { VoiceVariantSchema } from './seed-audio.ts'

export const GuidedListeningLevelSchema = z.enum(['A1', 'A2', 'B1', 'B2'])
export type GuidedListeningLevel = z.infer<typeof GuidedListeningLevelSchema>

export const GuidedListeningKeyExpressionSchema = z.object({
  expression: z.string().trim().min(1).max(160),
  meaningPt: z.string().trim().min(1).max(240)
})
export type GuidedListeningKeyExpression = z.infer<
  typeof GuidedListeningKeyExpressionSchema
>

export const GuidedListeningChunkSchema = z.object({
  chunk: z.string().trim().min(1).max(160),
  meaningPt: z.string().trim().min(1).max(240),
  reductionNote: z.string().trim().max(260).optional()
})
export type GuidedListeningChunk = z.infer<typeof GuidedListeningChunkSchema>

export const GuidedListeningTurnSchema = z.object({
  speaker: z.string().trim().min(1).max(40),
  voiceVariant: VoiceVariantSchema,
  text: z.string().trim().min(2).max(360),
  translationPt: z.string().trim().min(2).max(420),
  connectedSpeechNotePt: z.string().trim().max(380).optional(),
  chunks: z.array(GuidedListeningChunkSchema).min(1).max(8)
})
export type GuidedListeningTurn = z.infer<typeof GuidedListeningTurnSchema>

export const GuidedListeningQuestionSchema = z.object({
  promptEn: z.string().trim().min(3).max(240),
  promptPt: z.string().trim().min(3).max(260),
  options: z.array(z.string().trim().min(1).max(220)).min(3).max(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationPt: z.string().trim().min(3).max(380)
})
export type GuidedListeningQuestion = z.infer<
  typeof GuidedListeningQuestionSchema
>

export const GuidedListeningSessionSchema = z.object({
  id: z.string().trim().min(1).max(80),
  titlePt: z.string().trim().min(2).max(140),
  titleEn: z.string().trim().min(2).max(140),
  level: GuidedListeningLevelSchema,
  tag: z.string().trim().min(1).max(40),
  contextPt: z.string().trim().min(5).max(450),
  keyExpressions: z.array(GuidedListeningKeyExpressionSchema).min(2).max(4),
  turns: z.array(GuidedListeningTurnSchema).min(3).max(8),
  mainIdeaQuestion: GuidedListeningQuestionSchema,
  detailQuestions: z.array(GuidedListeningQuestionSchema).min(2).max(3)
})
export type GuidedListeningSession = z.infer<
  typeof GuidedListeningSessionSchema
>

export const GenerateGuidedListeningRequestSchema = z.object({
  topic: z.string().trim().min(3, 'Topic is too short').max(160, 'Topic is too long'),
  level: GuidedListeningLevelSchema.default('B1')
})
export type GenerateGuidedListeningRequest = z.infer<
  typeof GenerateGuidedListeningRequestSchema
>

export const ImportGuidedListeningAudioRequestSchema = z.object({
  level: GuidedListeningLevelSchema.default('B1'),
  topicHint: z.string().trim().max(120).optional()
})
export type ImportGuidedListeningAudioRequest = z.infer<
  typeof ImportGuidedListeningAudioRequestSchema
>

export type ImportGuidedListeningAudioResult =
  | { cancelled: true }
  | {
      cancelled: false
      fileName: string
      mimeType: string
      audioBytes: Uint8Array
      session: GuidedListeningSession
    }

/**
 * Computes a deterministic 0-100 comprehension score across Main Idea + Detail questions.
 */
export function computeGuidedListeningScore(
  session: Pick<GuidedListeningSession, 'mainIdeaQuestion' | 'detailQuestions'>,
  mainIdeaSelection: number | null,
  detailSelections: Record<number, number>
): { correct: number; total: number; score: number } {
  const total = 1 + session.detailQuestions.length
  let correct = 0

  if (mainIdeaSelection === session.mainIdeaQuestion.correctIndex) {
    correct += 1
  }
  session.detailQuestions.forEach((question, index) => {
    if (detailSelections[index] === question.correctIndex) {
      correct += 1
    }
  })

  return {
    correct,
    total,
    score: total > 0 ? Math.round((correct / total) * 100) : 0
  }
}

function normalizeSearchText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’']/g, "'")
    .replace(/[^a-z0-9'\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/**
 * Locates the first dialogue turn (0-based index) whose text contains the given expression.
 * Returns null when the expression does not appear verbatim (case/punctuation-insensitive).
 */
export function findExpressionTurnIndex(
  turns: readonly Pick<GuidedListeningTurn, 'text'>[],
  expression: string
): number | null {
  const needle = normalizeSearchText(expression)
  if (!needle) return null

  for (let i = 0; i < turns.length; i += 1) {
    const haystack = normalizeSearchText(turns[i]!.text)
    if (haystack.includes(needle)) {
      return i
    }
  }
  return null
}
