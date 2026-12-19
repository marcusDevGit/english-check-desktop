import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ListeningDiagnosticSetSchema,
  computeDiagnosticSummary,
  normalizeAndValidateDiagnosticSet,
  scoreComprehensionProbe,
  scoreRecognitionProbe,
  scoreSegmentationProbe,
  scoreSpeedProbe
} from '../src/shared/listening-diagnostic-contracts.ts'
import { LISTENING_DIAGNOSTIC_SETS } from '../src/renderer/src/data/listening-diagnostic-seed.ts'

describe('Listening Diagnostic Seed & 4-Dimension Scoring Engine', () => {
  it('validates all 4 curated diagnostic batteries and ensures targets appear in audio while distractors do not', () => {
    assert.ok(LISTENING_DIAGNOSTIC_SETS.length >= 4)

    for (const set of LISTENING_DIAGNOSTIC_SETS) {
      const parsed = ListeningDiagnosticSetSchema.safeParse(set)
      assert.equal(parsed.success, true, `Battery "${set.id}" failed Zod validation`)

      const normalizedRecAudio = set.recognition.audioText.toLowerCase()
      for (const target of set.recognition.targetWords) {
        assert.equal(
          normalizedRecAudio.includes(target.toLowerCase()),
          true,
          `Target "${target}" missing from recognition audio in "${set.id}"`
        )
      }
      for (const distractor of set.recognition.distractorWords) {
        assert.equal(
          normalizedRecAudio.includes(distractor.toLowerCase()),
          false,
          `Distractor "${distractor}" accidentally appears in recognition audio in "${set.id}"`
        )
      }

      for (const q of set.comprehension.questions) {
        assert.ok(q.correctIndex < q.options.length)
      }
      assert.ok(set.speed.correctIndex < set.speed.options.length)
    }
  })

  it('scores auditory recognition chips via F1 (penalizing both missed words and distractors)', () => {
    const targets = ['dinner', 'station', 'work', 'tonight']

    const perfect = scoreRecognitionProbe(targets, ['dinner', 'station', 'work', 'tonight'])
    assert.equal(perfect.score, 100)
    assert.equal(perfect.falsePositives, 0)
    assert.equal(perfect.missed, 0)

    const partial = scoreRecognitionProbe(targets, ['dinner', 'station', 'work', 'lunch'])
    assert.equal(partial.truePositives, 3)
    assert.equal(partial.falsePositives, 1)
    assert.equal(partial.missed, 1)
    assert.equal(partial.score, 75)

    // Tapping every chip cannot yield 100%
    const tapAll = scoreRecognitionProbe(targets, [
      ...targets,
      'lunch',
      'hungry',
      'morning',
      'meeting'
    ])
    assert.equal(tapAll.score, 67)

    const none = scoreRecognitionProbe(targets, ['lunch', 'hungry'])
    assert.equal(none.score, 0)
  })

  it('scores speech segmentation chunk ordering positionally', () => {
    const expected = ['I was gonna', 'call you,', 'but I got caught up', 'at work.']

    assert.equal(scoreSegmentationProbe(expected, expected).score, 100)
    assert.equal(
      scoreSegmentationProbe(expected, [
        'I was gonna',
        'but I got caught up',
        'call you,',
        'at work.'
      ]).score,
      50
    )
    assert.equal(
      scoreSegmentationProbe(expected, [...expected, 'for dinner later.']).score,
      80
    )
  })

  it('scores comprehension and isolates speed bottlenecks cleanly (1.0x vs 0.75x)', () => {
    const comp = scoreComprehensionProbe(
      [{ correctIndex: 0 }, { correctIndex: 1 }],
      { 0: 0, 1: 2 }
    )
    assert.deepEqual(comp, { score: 50, correct: 1, total: 2 })

    assert.deepEqual(scoreSpeedProbe(true, false), {
      score: 100,
      outcome: 'natural_ok'
    })
    assert.deepEqual(scoreSpeedProbe(false, true), {
      score: 45,
      outcome: 'speed_bottleneck'
    })
    assert.deepEqual(scoreSpeedProbe(false, false), {
      score: 20,
      outcome: 'missed_both'
    })
  })

  it('identifies the primary bottleneck accurately across dimensions', () => {
    const balanced = computeDiagnosticSummary({
      recognitionScore: 90,
      segmentationScore: 85,
      comprehensionScore: 100,
      speedScore: 100,
      speedOutcome: 'natural_ok'
    })
    assert.equal(balanced.primaryBottleneck, 'balanced')
    assert.equal(balanced.overallScore, 94)

    const speedIssue = computeDiagnosticSummary({
      recognitionScore: 90,
      segmentationScore: 80,
      comprehensionScore: 100,
      speedScore: 45,
      speedOutcome: 'speed_bottleneck'
    })
    assert.equal(speedIssue.primaryBottleneck, 'speed')

    const segmentationIssue = computeDiagnosticSummary({
      recognitionScore: 85,
      segmentationScore: 25,
      comprehensionScore: 50,
      speedScore: 45,
      speedOutcome: 'speed_bottleneck'
    })
    assert.equal(segmentationIssue.primaryBottleneck, 'segmentation')
  })

  it('normalizes and validates AI-generated diagnostic batteries against integrity rules', () => {
    const base = LISTENING_DIAGNOSTIC_SETS[0]!
    const normalized = normalizeAndValidateDiagnosticSet({
      ...base,
      recognition: {
        ...base.recognition,
        // Includes one invalid target not in audio and one distractor that accidentally IS in audio
        targetWords: [...base.recognition.targetWords, 'not-in-audio'],
        distractorWords: [...base.recognition.distractorWords, 'dinner']
      },
      speed: {
        ...base.speed,
        correctIndex: 3
      }
    })
    assert.equal(normalized.recognition.targetWords.includes('not-in-audio'), false)
    assert.equal(normalized.recognition.distractorWords.includes('dinner'), false)
    assert.equal(normalized.speed.correctIndex, 3)

    // Rejects when fewer than 3 valid targets remain
    assert.throws(
      () =>
        normalizeAndValidateDiagnosticSet({
          ...base,
          recognition: {
            ...base.recognition,
            targetWords: ['xyz1', 'xyz2', 'xyz3']
          }
        }),
      /valid target\/distractor/i
    )
  })
})
