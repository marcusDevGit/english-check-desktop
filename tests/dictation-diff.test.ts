import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  evaluateDictation,
  extractSaveableMissedWords,
  normalizeDictationToken
} from '../src/renderer/src/utils/dictation-diff.ts'

describe('Dictation LCS Diff & Scoring', () => {
  it('normalizes case, punctuation, and curly apostrophes while preserving contractions', () => {
    assert.equal(normalizeDictationToken('“Schedule,”'), 'schedule')
    assert.equal(normalizeDictationToken("I’ve!"), "i've")
    assert.equal(normalizeDictationToken('don’t?'), "don't")
  })

  it('scores an exact match at 100% ignoring punctuation and casing', () => {
    const result = evaluateDictation(
      "I've thought through the schedule, honestly.",
      "ive... wait no -> I've thought through the schedule honestly"
    )
    assert.equal(result.isExact, false)

    const exact = evaluateDictation(
      "I've thought through the schedule, honestly.",
      "i’ve thought through the schedule honestly"
    )
    assert.equal(exact.isExact, true)
    assert.equal(exact.score, 100)
    assert.equal(exact.correctCount, 6)
    assert.deepEqual(exact.missingWords, [])
    assert.deepEqual(exact.wrongWords, [])
  })

  it('detects missing, substituted, and extra words cleanly via LCS', () => {
    const result = evaluateDictation(
      'We should review the project schedule before Friday.',
      'We should review a project before Friday evening'
    )

    assert.equal(result.isExact, false)
    assert.equal(result.correctCount, 6)
    assert.equal(result.score, 75)
    assert.ok(result.tokens.some((t) => t.kind === 'substituted' && t.expected === 'the' && t.actual === 'a'))
    assert.ok(result.tokens.some((t) => t.kind === 'missing' && t.expected === 'schedule'))
    assert.ok(result.tokens.some((t) => t.kind === 'extra' && t.actual === 'evening'))
    assert.ok(result.missingWords.includes('schedule'))
    assert.ok(result.wrongWords.includes('evening'))
  })

  it('extracts deduplicated, punctuation-free missed words for Phrasebook quick-save', () => {
    const words = extractSaveableMissedWords({
      missingWords: ['“Schedule,”', 'schedule!', 'a', 'thought.', "I've", "i’ve"]
    })
    assert.deepEqual(words, ['Schedule', 'thought', "I've"])
  })
})
