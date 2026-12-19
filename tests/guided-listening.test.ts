import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  GuidedListeningSessionSchema,
  computeGuidedListeningScore,
  findExpressionTurnIndex
} from '../src/shared/guided-listening-contracts.ts'
import { GUIDED_LISTENING_SEED_SESSIONS } from '../src/renderer/src/data/guided-listening-seed.ts'

describe('Guided Listening Seed & Comprehension Scoring', () => {
  it('validates all curated offline Guided Listening sessions against Zod', () => {
    assert.ok(GUIDED_LISTENING_SEED_SESSIONS.length >= 5)

    for (const session of GUIDED_LISTENING_SEED_SESSIONS) {
      const parsed = GuidedListeningSessionSchema.safeParse(session)
      assert.equal(parsed.success, true, `Session "${session.id}" failed Zod validation`)
      assert.ok(
        session.mainIdeaQuestion.correctIndex < session.mainIdeaQuestion.options.length,
        `Session "${session.id}" mainIdea correctIndex out of range`
      )
      for (const detail of session.detailQuestions) {
        assert.ok(
          detail.correctIndex < detail.options.length,
          `Session "${session.id}" detail correctIndex out of range`
        )
      }
      for (const expr of session.keyExpressions) {
        const turnIdx = findExpressionTurnIndex(session.turns, expr.expression)
        assert.notEqual(
          turnIdx,
          null,
          `Key expression "${expr.expression}" not found in any turn of "${session.id}"`
        )
      }
    }
  })

  it('locates dialogue turns containing a key expression case- and punctuation-insensitively', () => {
    const sample = GUIDED_LISTENING_SEED_SESSIONS[0]!
    assert.equal(findExpressionTurnIndex(sample.turns, 'I was gonna'), 0)
    assert.equal(findExpressionTurnIndex(sample.turns, 'GOT CAUGHT UP'), 0)
    assert.equal(findExpressionTurnIndex(sample.turns, 'grab dinner?'), 2)
    assert.equal(findExpressionTurnIndex(sample.turns, 'nonexistent idiom'), null)
  })

  it('computes deterministic comprehension scores across Main Idea and Detail questions', () => {
    const sample = GUIDED_LISTENING_SEED_SESSIONS[0]!
    const zero = computeGuidedListeningScore(sample, null, {})
    assert.equal(zero.total, 3)
    assert.equal(zero.correct, 0)
    assert.equal(zero.score, 0)

    const partial = computeGuidedListeningScore(
      sample,
      sample.mainIdeaQuestion.correctIndex,
      { 0: sample.detailQuestions[0]!.correctIndex, 1: 99 }
    )
    assert.equal(partial.correct, 2)
    assert.equal(partial.score, 67)

    const perfect = computeGuidedListeningScore(
      sample,
      sample.mainIdeaQuestion.correctIndex,
      {
        0: sample.detailQuestions[0]!.correctIndex,
        1: sample.detailQuestions[1]!.correctIndex
      }
    )
    assert.equal(perfect.correct, 3)
    assert.equal(perfect.score, 100)
  })
})
