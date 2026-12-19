import { z } from 'zod'

export const DiagnosticBottleneckSchema = z.enum([
  'recognition',
  'segmentation',
  'comprehension',
  'speed',
  'balanced'
])
export type DiagnosticBottleneck = z.infer<typeof DiagnosticBottleneckSchema>

export const DiagnosticSpeedOutcomeSchema = z.enum([
  'natural_ok',
  'speed_bottleneck',
  'missed_both'
])
export type DiagnosticSpeedOutcome = z.infer<typeof DiagnosticSpeedOutcomeSchema>

export const ListeningDiagnosticLevelSchema = z.enum(['A2-B1', 'B1-B2'])
export type ListeningDiagnosticLevel = z.infer<typeof ListeningDiagnosticLevelSchema>

export const RecognitionProbeSchema = z.object({
  audioText: z.string().trim().min(5).max(320),
  translationPt: z.string().trim().min(5).max(380),
  targetWords: z.array(z.string().trim().min(1).max(40)).min(3).max(6),
  distractorWords: z.array(z.string().trim().min(1).max(40)).min(3).max(6),
  tipPt: z.string().trim().min(5).max(380)
})
export type RecognitionProbe = z.infer<typeof RecognitionProbeSchema>

export const SegmentationProbeSchema = z.object({
  audioText: z.string().trim().min(5).max(320),
  translationPt: z.string().trim().min(5).max(380),
  orderedChunks: z.array(z.string().trim().min(1).max(90)).min(3).max(5),
  distractorChunk: z.string().trim().min(1).max(90),
  connectedSpeechTipPt: z.string().trim().min(5).max(380)
})
export type SegmentationProbe = z.infer<typeof SegmentationProbeSchema>

export const ComprehensionProbeQuestionSchema = z.object({
  promptEn: z.string().trim().min(3).max(240),
  promptPt: z.string().trim().min(3).max(260),
  options: z.array(z.string().trim().min(1).max(220)).min(3).max(4),
  correctIndex: z.number().int().min(0).max(3),
  explanationPt: z.string().trim().min(3).max(380)
})
export type ComprehensionProbeQuestion = z.infer<
  typeof ComprehensionProbeQuestionSchema
>

export const ComprehensionProbeSchema = z.object({
  audioText: z.string().trim().min(10).max(420),
  translationPt: z.string().trim().min(10).max(480),
  questions: z.array(ComprehensionProbeQuestionSchema).length(2)
})
export type ComprehensionProbe = z.infer<typeof ComprehensionProbeSchema>

export const SpeedProbeSchema = z.object({
  audioText: z.string().trim().min(5).max(320),
  translationPt: z.string().trim().min(5).max(380),
  promptEn: z.string().trim().min(3).max(240),
  promptPt: z.string().trim().min(3).max(260),
  options: z.array(z.string().trim().min(1).max(220)).min(3).max(4),
  correctIndex: z.number().int().min(0).max(3),
  reductionTipPt: z.string().trim().min(5).max(380)
})
export type SpeedProbe = z.infer<typeof SpeedProbeSchema>

export const ListeningDiagnosticSetSchema = z.object({
  id: z.string().trim().min(2).max(60),
  titlePt: z.string().trim().min(2).max(140),
  titleEn: z.string().trim().min(2).max(140),
  descriptionPt: z.string().trim().min(5).max(320),
  descriptionEn: z.string().trim().min(5).max(320),
  level: ListeningDiagnosticLevelSchema,
  recognition: RecognitionProbeSchema,
  segmentation: SegmentationProbeSchema,
  comprehension: ComprehensionProbeSchema,
  speed: SpeedProbeSchema
})
export type ListeningDiagnosticSet = z.infer<typeof ListeningDiagnosticSetSchema>

export const GenerateListeningDiagnosticRequestSchema = z.object({
  topic: z.string().trim().max(140).optional(),
  level: ListeningDiagnosticLevelSchema.default('A2-B1')
})
export type GenerateListeningDiagnosticRequest = z.infer<
  typeof GenerateListeningDiagnosticRequestSchema
>

export const SaveListeningDiagnosticRequestSchema = z.object({
  setId: z.string().trim().min(1).max(60),
  level: ListeningDiagnosticLevelSchema,
  recognitionScore: z.number().int().min(0).max(100),
  segmentationScore: z.number().int().min(0).max(100),
  comprehensionScore: z.number().int().min(0).max(100),
  speedScore: z.number().int().min(0).max(100),
  overallScore: z.number().int().min(0).max(100),
  primaryBottleneck: DiagnosticBottleneckSchema,
  speedOutcome: DiagnosticSpeedOutcomeSchema,
  durationSeconds: z.number().int().nonnegative().default(180)
})
export type SaveListeningDiagnosticRequest = z.infer<
  typeof SaveListeningDiagnosticRequestSchema
>

export const ListeningDiagnosticRecordSchema = z.object({
  id: z.number().int(),
  setId: z.string(),
  level: ListeningDiagnosticLevelSchema,
  recognitionScore: z.number().int().min(0).max(100),
  segmentationScore: z.number().int().min(0).max(100),
  comprehensionScore: z.number().int().min(0).max(100),
  speedScore: z.number().int().min(0).max(100),
  overallScore: z.number().int().min(0).max(100),
  primaryBottleneck: DiagnosticBottleneckSchema,
  speedOutcome: DiagnosticSpeedOutcomeSchema,
  createdAt: z.string()
})
export type ListeningDiagnosticRecord = z.infer<
  typeof ListeningDiagnosticRecordSchema
>

function normalizeToken(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ')
}

export function scoreRecognitionProbe(
  targetWords: readonly string[],
  selectedWords: readonly string[]
): {
  score: number
  truePositives: number
  falsePositives: number
  missed: number
  totalTargets: number
} {
  const targetSet = new Set(targetWords.map(normalizeToken).filter(Boolean))
  const selectedSet = new Set(selectedWords.map(normalizeToken).filter(Boolean))

  let truePositives = 0
  let falsePositives = 0

  for (const word of selectedSet) {
    if (targetSet.has(word)) {
      truePositives += 1
    } else {
      falsePositives += 1
    }
  }

  const missed = Math.max(0, targetSet.size - truePositives)
  if (targetSet.size === 0 || selectedSet.size === 0 || truePositives === 0) {
    return {
      score: 0,
      truePositives,
      falsePositives,
      missed,
      totalTargets: targetSet.size
    }
  }

  const precision = truePositives / selectedSet.size
  const recall = truePositives / targetSet.size
  const f1 = (2 * precision * recall) / (precision + recall)

  return {
    score: Math.round(f1 * 100),
    truePositives,
    falsePositives,
    missed,
    totalTargets: targetSet.size
  }
}

export function scoreSegmentationProbe(
  expectedChunks: readonly string[],
  selectedChunks: readonly string[]
): {
  score: number
  correctPositions: number
  totalChunks: number
} {
  const totalChunks = expectedChunks.length
  const denom = Math.max(totalChunks, selectedChunks.length)
  if (denom === 0) {
    return { score: 0, correctPositions: 0, totalChunks: 0 }
  }

  let correctPositions = 0
  for (let i = 0; i < totalChunks; i += 1) {
    const expected = normalizeToken(expectedChunks[i] ?? '')
    const actual = normalizeToken(selectedChunks[i] ?? '')
    if (expected && expected === actual) {
      correctPositions += 1
    }
  }

  return {
    score: Math.round((correctPositions / denom) * 100),
    correctPositions,
    totalChunks
  }
}

export function scoreComprehensionProbe(
  questions: readonly Pick<ComprehensionProbeQuestion, 'correctIndex'>[],
  selectedIndices: Record<number, number>
): { score: number; correct: number; total: number } {
  const total = questions.length
  if (total === 0) return { score: 0, correct: 0, total: 0 }

  let correct = 0
  questions.forEach((question, index) => {
    if (selectedIndices[index] === question.correctIndex) {
      correct += 1
    }
  })

  return {
    score: Math.round((correct / total) * 100),
    correct,
    total
  }
}

export function scoreSpeedProbe(
  correctAtNormalSpeed: boolean,
  correctAtSlowSpeed: boolean
): { score: number; outcome: DiagnosticSpeedOutcome } {
  if (correctAtNormalSpeed) {
    return { score: 100, outcome: 'natural_ok' }
  }
  if (correctAtSlowSpeed) {
    return { score: 45, outcome: 'speed_bottleneck' }
  }
  return { score: 20, outcome: 'missed_both' }
}

export function computeDiagnosticSummary(scores: {
  recognitionScore: number
  segmentationScore: number
  comprehensionScore: number
  speedScore: number
  speedOutcome: DiagnosticSpeedOutcome
}): { overallScore: number; primaryBottleneck: DiagnosticBottleneck } {
  const overallScore = Math.round(
    (scores.recognitionScore +
      scores.segmentationScore +
      scores.comprehensionScore +
      scores.speedScore) /
      4
  )

  if (
    scores.recognitionScore >= 80 &&
    scores.segmentationScore >= 80 &&
    scores.comprehensionScore >= 80 &&
    scores.speedScore >= 80
  ) {
    return { overallScore, primaryBottleneck: 'balanced' }
  }

  const orderedCandidates: Array<{ key: DiagnosticBottleneck; score: number }> = [
    ...(scores.speedOutcome === 'speed_bottleneck'
      ? [{ key: 'speed' as const, score: scores.speedScore }]
      : []),
    { key: 'segmentation', score: scores.segmentationScore },
    { key: 'recognition', score: scores.recognitionScore },
    { key: 'comprehension', score: scores.comprehensionScore },
    ...(scores.speedOutcome !== 'speed_bottleneck'
      ? [{ key: 'speed' as const, score: scores.speedScore }]
      : [])
  ]

  let lowest = orderedCandidates[0]!
  for (const candidate of orderedCandidates) {
    if (candidate.score < lowest.score) {
      lowest = candidate
    }
  }

  return { overallScore, primaryBottleneck: lowest.key }
}

/**
 * Post-processes and validates an AI-generated diagnostic battery so target words
 * strictly exist in the recognition audio, distractors never appear in it, and all
 * multiple-choice correctIndex values stay within option bounds.
 */
export function normalizeAndValidateDiagnosticSet(
  raw: ListeningDiagnosticSet
): ListeningDiagnosticSet {
  const normalizedAudio = raw.recognition.audioText.toLowerCase()

  const seenTargets = new Set<string>()
  const validTargets: string[] = []
  for (const word of raw.recognition.targetWords) {
    const clean = word.trim()
    const key = clean.toLowerCase()
    if (!clean || seenTargets.has(key) || !normalizedAudio.includes(key)) {
      continue
    }
    seenTargets.add(key)
    validTargets.push(clean)
  }

  const seenDistractors = new Set<string>()
  const validDistractors: string[] = []
  for (const word of raw.recognition.distractorWords) {
    const clean = word.trim()
    const key = clean.toLowerCase()
    if (
      !clean ||
      seenTargets.has(key) ||
      seenDistractors.has(key) ||
      normalizedAudio.includes(key)
    ) {
      continue
    }
    seenDistractors.add(key)
    validDistractors.push(clean)
  }

  if (validTargets.length < 3 || validDistractors.length < 3) {
    throw new Error(
      'Generated diagnostic recognition probe did not contain enough valid target/distractor words.'
    )
  }

  const clampIdx = (index: number, length: number): number =>
    Math.min(Math.max(0, index), Math.max(0, length - 1))

  return {
    ...raw,
    recognition: {
      ...raw.recognition,
      targetWords: validTargets.slice(0, 6),
      distractorWords: validDistractors.slice(0, 6)
    },
    comprehension: {
      ...raw.comprehension,
      questions: raw.comprehension.questions.map((q) => ({
        ...q,
        correctIndex: clampIdx(q.correctIndex, q.options.length)
      }))
    },
    speed: {
      ...raw.speed,
      correctIndex: clampIdx(raw.speed.correctIndex, raw.speed.options.length)
    }
  }
}
