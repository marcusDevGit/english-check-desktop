import { z } from 'zod'

export const WordEvaluationSchema = z.object({
  word: z.string(),
  status: z.enum(['accurate', 'stress_issue', 'mispronounced']),
  score: z.number().min(0).max(100),
  ipaExpected: z.string().optional(),
  note: z.string().optional()
})
export type WordEvaluation = z.infer<typeof WordEvaluationSchema>

export const FlaggedPhonemeSchema = z.object({
  word: z.string(),
  expectedSound: z.string(),
  userIssue: z.string()
})

export const AnalyzePronunciationResponseSchema = z.object({
  overallScore: z.number().min(0).max(100),
  fluencyNote: z.string(),
  words: z.array(WordEvaluationSchema),
  articulatoryTip: z.string(),
  flaggedPhonemes: z.array(FlaggedPhonemeSchema)
})
export type AnalyzePronunciationResponse = z.infer<
  typeof AnalyzePronunciationResponseSchema
>

export const CheckGrammarResponseSchema = z.object({
  naturalnessScore: z.number().min(0).max(100),
  correctedText: z.string(),
  naturalAlternatives: z.array(
    z.object({
      label: z.string(),
      text: z.string()
    })
  ),
  explanations: z.array(
    z.object({
      rule: z.string(),
      detail: z.string()
    })
  )
})
export type CheckGrammarResponse = z.infer<typeof CheckGrammarResponseSchema>

export const EvaluateOpenQaResponseSchema = z.object({
  score: z.number().min(0).max(100),
  transcript: z.string(),
  coveredTopics: z.array(z.string()),
  missingTopics: z.array(z.string()),
  feedback: z.string(),
  improvedAnswer: z.string()
})
export type EvaluateOpenQaResponse = z.infer<typeof EvaluateOpenQaResponseSchema>

export const RoleplayMessageSchema = z.object({
  role: z.enum(['assistant', 'user']),
  content: z.string().trim().min(1).max(1500)
})
export type RoleplayMessage = z.infer<typeof RoleplayMessageSchema>

export const RoleplayChatItemSchema = RoleplayMessageSchema.extend({
  feedback: z.string().optional()
})
export type RoleplayChatItem = z.infer<typeof RoleplayChatItemSchema>
