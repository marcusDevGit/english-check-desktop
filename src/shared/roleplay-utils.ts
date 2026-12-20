import { z } from 'zod'

export const ROLEPLAY_SKILL_KEYS = [
  'listening',
  'speaking',
  'grammar',
  'vocabulary',
  'fluency'
] as const

export type RoleplaySkillKey = (typeof ROLEPLAY_SKILL_KEYS)[number]

export const RoleplayListeningCheckSchema = z.object({
  questionPt: z.string().trim().min(1),
  options: z.array(z.string().trim().min(1)).min(2).max(4),
  correctIndex: z.number().int().min(0).max(3)
})
export type RoleplayListeningCheck = z.infer<typeof RoleplayListeningCheckSchema>

export const RoleplayActiveListeningMetricsSchema = z.object({
  enabled: z.boolean(),
  totalAssistantTurns: z.number().int().nonnegative(),
  revealedBeforeReplyingCount: z.number().int().nonnegative(),
  checkpointsTotal: z.number().int().nonnegative(),
  checkpointsCorrect: z.number().int().nonnegative()
})
export type RoleplayActiveListeningMetrics = z.infer<
  typeof RoleplayActiveListeningMetricsSchema
>

export const RoleplaySkillIndicatorSchema = z.object({
  score: z.number().min(0).max(100),
  notePt: z.string().trim().min(1)
})
export type RoleplaySkillIndicator = z.infer<typeof RoleplaySkillIndicatorSchema>

export const RoleplaySkillBreakdownSchema = z.object({
  listening: RoleplaySkillIndicatorSchema,
  speaking: RoleplaySkillIndicatorSchema,
  grammar: RoleplaySkillIndicatorSchema,
  vocabulary: RoleplaySkillIndicatorSchema,
  fluency: RoleplaySkillIndicatorSchema
})
export type RoleplaySkillBreakdown = z.infer<typeof RoleplaySkillBreakdownSchema>

function hashSeed(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function normalizeListeningCheck(
  check: RoleplayListeningCheck | null | undefined,
  options?: { shuffle?: boolean }
): RoleplayListeningCheck | undefined {
  if (!check || check.options.length < 2) {
    return undefined
  }
  const questionPt = check.questionPt.trim()
  const trimmedOptions = check.options.map((option) => option.trim())
  const clampedIndex = Math.min(
    Math.max(0, Math.trunc(check.correctIndex)),
    trimmedOptions.length - 1
  )

  if (options?.shuffle === false) {
    return {
      questionPt,
      options: trimmedOptions,
      correctIndex: clampedIndex
    }
  }

  const tagged = trimmedOptions.map((text, idx) => ({
    text,
    isCorrect: idx === clampedIndex
  }))

  let state = hashSeed(`${questionPt}|${trimmedOptions.join('|')}`)
  for (let i = tagged.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const j = state % (i + 1)
    const tmp = tagged[i]
    tagged[i] = tagged[j]
    tagged[j] = tmp
  }

  const nextCorrectIndex = tagged.findIndex((item) => item.isCorrect)
  return {
    questionPt,
    options: tagged.map((item) => item.text),
    correctIndex: nextCorrectIndex >= 0 ? nextCorrectIndex : 0
  }
}

export function computeListeningIndependencePct(
  metrics: RoleplayActiveListeningMetrics
): number {
  if (metrics.totalAssistantTurns <= 0) {
    return 100
  }
  const unrevealed = Math.max(
    0,
    metrics.totalAssistantTurns - metrics.revealedBeforeReplyingCount
  )
  return Math.round((unrevealed / metrics.totalAssistantTurns) * 100)
}

export function computeCheckpointAccuracyPct(
  metrics: RoleplayActiveListeningMetrics
): number | null {
  if (metrics.checkpointsTotal <= 0) {
    return null
  }
  const boundedCorrect = Math.min(
    Math.max(0, metrics.checkpointsCorrect),
    metrics.checkpointsTotal
  )
  return Math.round((boundedCorrect / metrics.checkpointsTotal) * 100)
}

const FOCUS_PRIORITY_ORDER: readonly RoleplaySkillKey[] = [
  'listening',
  'speaking',
  'fluency',
  'grammar',
  'vocabulary'
]

export function identifyFocusSkill(skills: RoleplaySkillBreakdown): {
  key: RoleplaySkillKey
  indicator: RoleplaySkillIndicator
} {
  let lowestKey: RoleplaySkillKey = FOCUS_PRIORITY_ORDER[0]
  let lowestScore = skills[lowestKey].score

  for (const key of FOCUS_PRIORITY_ORDER.slice(1)) {
    const score = skills[key].score
    if (score < lowestScore) {
      lowestScore = score
      lowestKey = key
    }
  }

  return {
    key: lowestKey,
    indicator: skills[lowestKey]
  }
}
