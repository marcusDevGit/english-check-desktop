import type {
  DiagnosticBottleneck,
  ListeningDiagnosticRecord
} from './listening-diagnostic-contracts.ts'

export const IMPORTABLE_AUDIO_EXTENSIONS = [
  'mp3',
  'wav',
  'm4a',
  'ogg',
  'webm'
] as const

const EXTENSION_MIME_MAP: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.webm': 'audio/webm'
}

export function resolveImportedAudioMimeType(filePath: string): string | null {
  const clean = filePath.trim().toLowerCase()
  const dotIdx = clean.lastIndexOf('.')
  if (dotIdx < 0) return null
  const ext = clean.slice(dotIdx)
  return EXTENSION_MIME_MAP[ext] ?? null
}

export interface PhrasebookAudioSnapshot {
  audioAttemptsCount: number
  audioCorrectCount: number
  nextReviewAt: string | null
  fsrsState: 'new' | 'learning' | 'review' | 'relearning'
  fsrsStability: number
}

export interface ListeningAnalyticsSummary {
  totalDiagnostics: number
  latestDiagnostic: ListeningDiagnosticRecord | null
  overallAverage: number | null
  overallDelta: number | null
  dimensionAverages: {
    recognition: number | null
    segmentation: number | null
    comprehension: number | null
    speed: number | null
  }
  speedBreakdown: {
    total: number
    naturalOkCount: number
    speedBottleneckCount: number
    missedBothCount: number
    naturalSuccessRatePct: number | null
  }
  dominantBottleneck: DiagnosticBottleneck | null
  flashcards: {
    totalPhrases: number
    practicedPhrases: number
    totalAttempts: number
    totalCorrect: number
    recognitionAccuracyPct: number | null
    dueCount: number
    masteredCount: number
  }
}

export function computeListeningAnalyticsSummary(
  diagnostics: readonly ListeningDiagnosticRecord[],
  phrases: readonly PhrasebookAudioSnapshot[],
  nowMs: number = Date.now()
): ListeningAnalyticsSummary {
  const sorted = [...diagnostics].sort(
    (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
  )
  const totalDiagnostics = sorted.length
  const latestDiagnostic = sorted[0] ?? null
  const oldestDiagnostic = sorted.length >= 2 ? sorted[sorted.length - 1]! : null

  let overallSum = 0
  let recSum = 0
  let segSum = 0
  let compSum = 0
  let speedSum = 0
  let naturalOkCount = 0
  let speedBottleneckCount = 0
  let missedBothCount = 0

  const bottleneckCounts = new Map<DiagnosticBottleneck, number>()

  for (const record of sorted) {
    overallSum += record.overallScore
    recSum += record.recognitionScore
    segSum += record.segmentationScore
    compSum += record.comprehensionScore
    speedSum += record.speedScore

    if (record.speedOutcome === 'natural_ok') {
      naturalOkCount += 1
    } else if (record.speedOutcome === 'speed_bottleneck') {
      speedBottleneckCount += 1
    } else {
      missedBothCount += 1
    }

    bottleneckCounts.set(
      record.primaryBottleneck,
      (bottleneckCounts.get(record.primaryBottleneck) ?? 0) + 1
    )
  }

  let dominantBottleneck: DiagnosticBottleneck | null = null
  if (totalDiagnostics > 0) {
    const nonBalancedOrder: readonly DiagnosticBottleneck[] = [
      'recognition',
      'segmentation',
      'comprehension',
      'speed'
    ]
    let bestCount = 0
    for (const key of nonBalancedOrder) {
      const count = bottleneckCounts.get(key) ?? 0
      if (count > bestCount) {
        bestCount = count
        dominantBottleneck = key
      }
    }
    if (!dominantBottleneck) {
      dominantBottleneck = 'balanced'
    }
  }

  let practicedPhrases = 0
  let totalAttempts = 0
  let totalCorrect = 0
  let dueCount = 0
  let masteredCount = 0

  for (const phrase of phrases) {
    if (phrase.audioAttemptsCount > 0) {
      practicedPhrases += 1
      totalAttempts += phrase.audioAttemptsCount
      totalCorrect += Math.min(phrase.audioCorrectCount, phrase.audioAttemptsCount)
    }

    const dueTime = phrase.nextReviewAt ? Date.parse(phrase.nextReviewAt) : null
    if (dueTime === null || Number.isNaN(dueTime) || dueTime <= nowMs) {
      dueCount += 1
    }

    if (phrase.fsrsState === 'review' && phrase.fsrsStability >= 5) {
      masteredCount += 1
    }
  }

  return {
    totalDiagnostics,
    latestDiagnostic,
    overallAverage:
      totalDiagnostics > 0 ? Math.round(overallSum / totalDiagnostics) : null,
    overallDelta:
      latestDiagnostic && oldestDiagnostic
        ? Math.round(latestDiagnostic.overallScore - oldestDiagnostic.overallScore)
        : null,
    dimensionAverages: {
      recognition: totalDiagnostics > 0 ? Math.round(recSum / totalDiagnostics) : null,
      segmentation: totalDiagnostics > 0 ? Math.round(segSum / totalDiagnostics) : null,
      comprehension: totalDiagnostics > 0 ? Math.round(compSum / totalDiagnostics) : null,
      speed: totalDiagnostics > 0 ? Math.round(speedSum / totalDiagnostics) : null
    },
    speedBreakdown: {
      total: totalDiagnostics,
      naturalOkCount,
      speedBottleneckCount,
      missedBothCount,
      naturalSuccessRatePct:
        totalDiagnostics > 0
          ? Math.round((naturalOkCount / totalDiagnostics) * 100)
          : null
    },
    dominantBottleneck,
    flashcards: {
      totalPhrases: phrases.length,
      practicedPhrases,
      totalAttempts,
      totalCorrect,
      recognitionAccuracyPct:
        totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
      dueCount,
      masteredCount
    }
  }
}
