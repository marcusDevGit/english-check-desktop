import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ROLEPLAY_SCENARIO_PRESETS } from '../src/renderer/src/data/roleplay-scenarios.ts'
import {
  RoleplayTurnResponseSchema,
  SummarizeRoleplayRequestSchema,
  SummarizeRoleplayResponseSchema
} from '../src/shared/ipc-contracts.ts'
import {
  ROLEPLAY_SKILL_KEYS,
  RoleplayListeningCheckSchema,
  computeCheckpointAccuracyPct,
  computeListeningIndependencePct,
  identifyFocusSkill,
  normalizeListeningCheck
} from '../src/shared/roleplay-utils.ts'

describe('Roleplay Active Listening & 5 Skill Indicators', () => {
  it('validates SummarizeRoleplayResponseSchema with all 5 independent skill indicators', () => {
    const parsed = SummarizeRoleplayResponseSchema.parse({
      overallScore: 81,
      summaryPt: 'Boa condução da conversa, com margem para reforçar escuta ativa.',
      skills: {
        listening: { score: 72, notePt: 'Precisou abrir legenda em 1 turno.' },
        speaking: { score: 85, notePt: 'Respondeu com clareza aos objetivos.' },
        grammar: { score: 78, notePt: 'Atenção a tempos verbais no passado.' },
        vocabulary: { score: 84, notePt: 'Bom uso de termos técnicos.' },
        fluency: { score: 86, notePt: 'Transições naturais entre ideias.' }
      },
      naturalExpressions: [
        { phrase: 'wrap up', notePt: 'encerrar uma tarefa ou reunião' }
      ],
      grammarHighlights: [],
      flaggedPhonemes: []
    })

    assert.equal(Object.keys(parsed.skills).length, 5)
    assert.deepEqual(Object.keys(parsed.skills), [...ROLEPLAY_SKILL_KEYS])
    assert.equal(identifyFocusSkill(parsed.skills).key, 'listening')
  })

  it('normalizes listeningCheck indices safely within option bounds and shuffles deterministically', () => {
    const clampedHigh = normalizeListeningCheck(
      {
        questionPt: 'O que foi pedido?',
        options: ['Opção A', 'Opção B', 'Opção C'],
        correctIndex: 9
      },
      { shuffle: false }
    )
    assert.equal(clampedHigh?.correctIndex, 2)

    const clampedLow = normalizeListeningCheck(
      {
        questionPt: 'O que foi pedido?',
        options: ['Opção A', 'Opção B'],
        correctIndex: -4
      },
      { shuffle: false }
    )
    assert.equal(clampedLow?.correctIndex, 0)
    assert.equal(normalizeListeningCheck(null), undefined)

    // Shuffling preserves the exact correct answer text and varies index across prompts
    const observedIndices = new Set<number>()
    for (let i = 0; i < 12; i++) {
      const normalized = normalizeListeningCheck({
        questionPt: `Pergunta de escuta #${i}?`,
        options: [`Resposta correta ${i}`, `Distrator X ${i}`, `Distrator Y ${i}`],
        correctIndex: 0
      })
      assert.ok(normalized)
      assert.equal(normalized.options[normalized.correctIndex], `Resposta correta ${i}`)
      observedIndices.add(normalized.correctIndex)
    }
    assert.ok(observedIndices.size >= 2)
  })

  it('computes audio-only independence and checkpoint accuracy metrics accurately', () => {
    const metrics = {
      enabled: true,
      totalAssistantTurns: 4,
      revealedBeforeReplyingCount: 1,
      checkpointsTotal: 3,
      checkpointsCorrect: 2
    }

    assert.equal(computeListeningIndependencePct(metrics), 75)
    assert.equal(computeCheckpointAccuracyPct(metrics), 67)

    assert.equal(
      computeListeningIndependencePct({
        enabled: true,
        totalAssistantTurns: 0,
        revealedBeforeReplyingCount: 0,
        checkpointsTotal: 0,
        checkpointsCorrect: 0
      }),
      100
    )
    assert.equal(
      computeCheckpointAccuracyPct({
        enabled: true,
        totalAssistantTurns: 2,
        revealedBeforeReplyingCount: 0,
        checkpointsTotal: 0,
        checkpointsCorrect: 0
      }),
      null
    )
  })

  it('accepts RoleplayTurnResponseSchema with and without listeningCheck and optional request metrics', () => {
    const turnWithCheck = RoleplayTurnResponseSchema.parse({
      userTranscript: 'Yesterday I finished the database migration.',
      assistantReply: 'Great! Are you blocked on anything before the demo?',
      achievedObjectives: ['Share one completed task from yesterday'],
      turnFeedback: 'Ótima resposta direta.',
      suggestedScore: 86,
      listeningCheck: {
        questionPt: 'O que o interlocutor perguntou em seguida?',
        options: [
          'Se há algum bloqueio antes da demo',
          'Qual banco de dados foi removido',
          'Quem vai apresentar a demo'
        ],
        correctIndex: 0
      }
    })
    assert.equal(turnWithCheck.listeningCheck?.correctIndex, 0)

    const turnWithoutCheck = RoleplayTurnResponseSchema.parse({
      userTranscript: 'Sounds good.',
      assistantReply: 'See you tomorrow!',
      achievedObjectives: [],
      turnFeedback: 'Curto e claro.',
      suggestedScore: 80
    })
    assert.equal(turnWithoutCheck.listeningCheck, undefined)

    const summaryRequest = SummarizeRoleplayRequestSchema.parse({
      persona: 'Engineering Manager',
      scenario: 'Daily standup',
      objectives: ['Share update'],
      history: [
        { role: 'assistant', content: 'Morning! Any updates?' },
        { role: 'user', content: 'I finished the API tests.' }
      ],
      activeListeningMetrics: {
        enabled: true,
        totalAssistantTurns: 1,
        revealedBeforeReplyingCount: 0,
        checkpointsTotal: 1,
        checkpointsCorrect: 1
      }
    })
    assert.equal(summaryRequest.activeListeningMetrics?.checkpointsCorrect, 1)
  })

  it('validates all preset scenarios have valid PT-BR and EN opening listening checks', () => {
    assert.ok(ROLEPLAY_SCENARIO_PRESETS.length >= 5)
    for (const preset of ROLEPLAY_SCENARIO_PRESETS) {
      const pt = RoleplayListeningCheckSchema.parse(preset.openingListeningCheckPt)
      const en = RoleplayListeningCheckSchema.parse(preset.openingListeningCheckEn)
      assert.equal(pt.options.length, 3)
      assert.equal(en.options.length, 3)
      assert.ok(pt.correctIndex >= 0 && pt.correctIndex < pt.options.length)
      assert.ok(en.correctIndex >= 0 && en.correctIndex < en.options.length)
      assert.equal(pt.correctIndex, en.correctIndex)
    }
  })
})
