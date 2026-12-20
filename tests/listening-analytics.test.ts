import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ImportGuidedListeningAudioRequestSchema,
  computeListeningAnalyticsSummary,
  resolveImportedAudioMimeType
} from '../src/shared/ipc-contracts.ts'

describe('Listening Audio Import & Analytics', () => {
  it('resolves supported audio MIME types case-insensitively and rejects unsupported files', () => {
    assert.equal(resolveImportedAudioMimeType('podcast-clip.mp3'), 'audio/mpeg')
    assert.equal(resolveImportedAudioMimeType('C:\\Clips\\INTERVIEW.WAV'), 'audio/wav')
    assert.equal(resolveImportedAudioMimeType('meeting.m4a'), 'audio/mp4')
    assert.equal(resolveImportedAudioMimeType('voice.ogg'), 'audio/ogg')
    assert.equal(resolveImportedAudioMimeType('clip.webm'), 'audio/webm')
    assert.equal(resolveImportedAudioMimeType('notes.txt'), null)
    assert.equal(resolveImportedAudioMimeType('malware.exe'), null)
    assert.equal(resolveImportedAudioMimeType('noextension'), null)
  })

  it('validates ImportGuidedListeningAudioRequestSchema defaults and limits', () => {
    const defaults = ImportGuidedListeningAudioRequestSchema.parse({})
    assert.equal(defaults.level, 'B1')

    const custom = ImportGuidedListeningAudioRequestSchema.parse({
      level: 'A1',
      topicHint: 'Coffee shop small talk'
    })
    assert.equal(custom.level, 'A1')
    assert.equal(custom.topicHint, 'Coffee shop small talk')

    assert.equal(
      ImportGuidedListeningAudioRequestSchema.safeParse({ level: 'C2' }).success,
      false
    )
    assert.equal(
      ImportGuidedListeningAudioRequestSchema.safeParse({
        topicHint: 'a'.repeat(121)
      }).success,
      false
    )
  })

  it('aggregates Listening Diagnostics, 1.0x vs 0.75x outcomes, and Audio Flashcards FSRS metrics', () => {
    const nowMs = Date.parse('2026-12-20T12:00:00.000Z')
    const empty = computeListeningAnalyticsSummary([], [], nowMs)
    assert.equal(empty.totalDiagnostics, 0)
    assert.equal(empty.overallAverage, null)
    assert.equal(empty.dominantBottleneck, null)
    assert.equal(empty.flashcards.recognitionAccuracyPct, null)

    const summary = computeListeningAnalyticsSummary(
      [
        {
          id: 1,
          setId: 'daily-work-core',
          level: 'A2-B1',
          recognitionScore: 70,
          segmentationScore: 60,
          comprehensionScore: 80,
          speedScore: 60,
          overallScore: 68,
          speedOutcome: 'speed_bottleneck',
          primaryBottleneck: 'segmentation',
          createdAt: '2026-12-10T10:00:00.000Z'
        },
        {
          id: 2,
          setId: 'meetings-connected',
          level: 'B1-B2',
          recognitionScore: 90,
          segmentationScore: 70,
          comprehensionScore: 90,
          speedScore: 100,
          overallScore: 88,
          speedOutcome: 'natural_ok',
          primaryBottleneck: 'segmentation',
          createdAt: '2026-12-18T10:00:00.000Z'
        }
      ],
      [
        {
          audioAttemptsCount: 4,
          audioCorrectCount: 3,
          nextReviewAt: '2026-12-19T12:00:00.000Z',
          fsrsState: 'review',
          fsrsStability: 6.5
        },
        {
          audioAttemptsCount: 2,
          audioCorrectCount: 2,
          nextReviewAt: '2026-12-25T12:00:00.000Z',
          fsrsState: 'review',
          fsrsStability: 12
        },
        {
          audioAttemptsCount: 0,
          audioCorrectCount: 0,
          nextReviewAt: null,
          fsrsState: 'new',
          fsrsStability: 0
        }
      ],
      nowMs
    )

    assert.equal(summary.totalDiagnostics, 2)
    assert.equal(summary.overallAverage, 78)
    assert.equal(summary.overallDelta, 20)
    assert.equal(summary.dimensionAverages.recognition, 80)
    assert.equal(summary.dimensionAverages.segmentation, 65)
    assert.equal(summary.dimensionAverages.comprehension, 85)
    assert.equal(summary.dimensionAverages.speed, 80)
    assert.equal(summary.speedBreakdown.naturalOkCount, 1)
    assert.equal(summary.speedBreakdown.speedBottleneckCount, 1)
    assert.equal(summary.speedBreakdown.naturalSuccessRatePct, 50)
    assert.equal(summary.dominantBottleneck, 'segmentation')

    assert.equal(summary.flashcards.totalPhrases, 3)
    assert.equal(summary.flashcards.practicedPhrases, 2)
    assert.equal(summary.flashcards.totalAttempts, 6)
    assert.equal(summary.flashcards.totalCorrect, 5)
    assert.equal(summary.flashcards.recognitionAccuracyPct, 83)
    assert.equal(summary.flashcards.dueCount, 2)
    assert.equal(summary.flashcards.masteredCount, 2)
  })
})
