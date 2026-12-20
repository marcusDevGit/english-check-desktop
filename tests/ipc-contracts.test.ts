import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  ActivityAttemptDataSchema,
  AnalyzePronunciationRequestSchema,
  BackupActionResultSchema,
  CheckGrammarRequestSchema,
  CompleteLessonActivityRequestSchema,
  DatabaseBackupPayloadSchema,
  DeleteSavedPhraseRequestSchema,
  ExplainDictationRequestSchema,
  ExplainDictationResponseSchema,
  ExportBackupRequestSchema,
  GeminiModelInfoSchema,
  GenerateCustomTrackRequestSchema,
  GenerateGuidedListeningRequestSchema,
  GenerateListeningDiagnosticRequestSchema,
  GetOfflineAudioRequestSchema,
  HasSeedAudioRequestSchema,
  LessonActivityRecordSchema,
  MAX_AUDIO_PAYLOAD_BYTES,
  OfflineAudioClipSchema,
  PomodoroConfigSchema,
  PreparePhraseRequestSchema,
  PreparePhraseResponseSchema,
  PrepareWordRequestSchema,
  PrepareWordResponseSchema,
  ResolvePhonemeErrorRequestSchema,
  ReviewPhrasebookAudioRequestSchema,
  RoleplayTurnRequestSchema,
  SaveAiSettingsRequestSchema,
  SaveApiKeyRequestSchema,
  SaveCustomPhraseRequestSchema,
  SaveListeningDiagnosticRequestSchema,
  SavePhrasebookItemRequestSchema,
  SettingsStatusSchema,
  SummarizeRoleplayRequestSchema,
  SummarizeRoleplayResponseSchema,
  TtsCacheStatsSchema,
  Uint8ArraySchema,
  UpdateStatusSchema
} from '../src/shared/ipc-contracts.ts'

describe('IPC Zod Contracts', () => {
  it('validates non-empty Uint8Array payloads within max byte limit and rejects empty, oversized, or plain ArrayBuffer', () => {
    const valid = Uint8ArraySchema.safeParse(new Uint8Array([1, 2, 3]))
    assert.equal(valid.success, true)

    const empty = Uint8ArraySchema.safeParse(new Uint8Array([]))
    assert.equal(empty.success, false)

    const oversized = Uint8ArraySchema.safeParse(
      new Uint8Array(MAX_AUDIO_PAYLOAD_BYTES + 1)
    )
    assert.equal(oversized.success, false)

    const rawBuffer = Uint8ArraySchema.safeParse(new ArrayBuffer(8))
    assert.equal(rawBuffer.success, false)
  })

  it('validates AnalyzePronunciationRequest payload cleanly', () => {
    const res = AnalyzePronunciationRequestSchema.safeParse({
      audio: new Uint8Array([10, 20, 30]),
      mimeType: 'audio/webm;codecs=opus',
      targetText: 'I thought they worked through both checklists.',
      accent: 'US',
      durationSeconds: 4
    })
    assert.equal(res.success, true)

    const badAccent = AnalyzePronunciationRequestSchema.safeParse({
      audio: new Uint8Array([10]),
      mimeType: 'audio/webm',
      targetText: 'Hello world',
      accent: 'AU'
    })
    assert.equal(badAccent.success, false)
  })

  it('defaults CheckGrammar context to work_tech and enforces non-empty text', () => {
    const parsed = CheckGrammarRequestSchema.parse({ text: 'Hello team' })
    assert.equal(parsed.context, 'work_tech')

    const empty = CheckGrammarRequestSchema.safeParse({ text: '   ' })
    assert.equal(empty.success, false)
  })

  it('requires either userMessage or audio+mimeType in RoleplayTurnRequestSchema', () => {
    const neither = RoleplayTurnRequestSchema.safeParse({
      persona: 'Alex',
      scenario: 'Daily standup sync',
      objectives: ['Share progress'],
      history: [{ role: 'assistant', content: 'How is it going?' }]
    })
    assert.equal(neither.success, false)

    const withText = RoleplayTurnRequestSchema.safeParse({
      persona: 'Alex',
      scenario: 'Daily standup sync',
      objectives: ['Share progress'],
      history: [{ role: 'assistant', content: 'How is it going?' }],
      userMessage: 'Yesterday I finished the API migration.'
    })
    assert.equal(withText.success, true)
  })

  it('enforces minimum length on GenerateCustomTrackRequestSchema and SaveApiKeyRequestSchema', () => {
    const shortTrack = GenerateCustomTrackRequestSchema.safeParse({
      level: 'B2',
      sourceText: 'Too short text'
    })
    assert.equal(shortTrack.success, false)

    const validTrack = GenerateCustomTrackRequestSchema.safeParse({
      level: 'B2',
      sourceText:
        'Distributed systems often trade strong consistency for lower read latency and higher availability across regions.'
    })
    assert.equal(validTrack.success, true)

    assert.equal(SaveApiKeyRequestSchema.safeParse({ apiKey: 'short' }).success, false)
    assert.equal(
      SaveApiKeyRequestSchema.safeParse({ apiKey: 'AIzaSyDummyExampleKey12345' }).success,
      true
    )
  })

  it('validates discriminated activity attempts and backward-compatible completion requests', () => {
    const legacyCompletion = CompleteLessonActivityRequestSchema.safeParse({
      activityId: 4,
      score: 88
    })
    assert.equal(legacyCompletion.success, true)

    const microWritingAttempt = CompleteLessonActivityRequestSchema.safeParse({
      activityId: 4,
      score: 91,
      attempt: {
        type: 'micro_writing',
        draft: 'We should decouple the webhook worker before Friday.',
        result: {
          naturalnessScore: 91,
          correctedText: 'We should decouple the webhook worker before Friday.',
          naturalAlternatives: [{ label: 'Concise', text: 'Let us decouple the webhook worker by Friday.' }],
          explanations: [{ rule: 'Clarity', detail: 'Natural and direct technical phrasing.' }]
        }
      }
    })
    assert.equal(microWritingAttempt.success, true)

    const invalidEmptyDraft = ActivityAttemptDataSchema.safeParse({
      type: 'micro_writing',
      draft: '   ',
      result: {
        naturalnessScore: 70,
        correctedText: 'Sample text',
        naturalAlternatives: [],
        explanations: []
      }
    })
    assert.equal(invalidEmptyDraft.success, false)

    const roleplayAttempt = ActivityAttemptDataSchema.safeParse({
      type: 'roleplay',
      history: [
        { role: 'assistant', content: 'Can you share today updates?' },
        { role: 'user', content: 'I finished the SQLite migration.' }
      ],
      achievedObjectives: ['Share progress'],
      suggestedScore: 86
    })
    assert.equal(roleplayAttempt.success, true)

    const parsedRecord = LessonActivityRecordSchema.parse({
      id: 1,
      lessonId: 2,
      stepOrder: 4,
      activityType: 'micro_writing',
      payload: {
        type: 'micro_writing',
        scenario: 'Standup update',
        taskPrompt: 'Write a quick status update.',
        targetExpressions: ['shipped', 'blocked on'],
        starterChips: ['Today I shipped', 'I am currently blocked on'],
        sampleAnswer: 'Today I shipped the PR and am unblocked.'
      },
      completed: false,
      score: null,
      updatedAt: null
    })
    assert.deepEqual(parsedRecord.attempts, [])
  })

  it('validates backup format requests, results, and versioned JSON backup payloads', () => {
    assert.equal(ExportBackupRequestSchema.safeParse({ format: 'db' }).success, true)
    assert.equal(ExportBackupRequestSchema.safeParse({ format: 'json' }).success, true)
    assert.equal(ExportBackupRequestSchema.safeParse({ format: 'csv' }).success, false)

    assert.equal(
      BackupActionResultSchema.safeParse({
        cancelled: true,
        format: null,
        filePath: null,
        recordCount: 0
      }).success,
      true
    )

    const validJsonBackup = DatabaseBackupPayloadSchema.safeParse({
      version: 1,
      exportedAt: '2026-12-01T15:00:00.000Z',
      tables: {
        studySessions: [
          {
            id: 1,
            type: 'pronunciation',
            durationSeconds: 45,
            score: 84,
            createdAt: '2026-12-01T14:55:00.000Z'
          }
        ],
        learningTracks: [],
        lessons: [],
        lessonActivities: [],
        lessonActivityAttempts: [],
        practiceItems: [
          {
            id: 1,
            trackId: 1,
            activityType: 'pronunciation',
            sentence: 'I thought about the schedule.',
            ipa: '/aɪ θɔːt əˈbaʊt ðə ˈskɛdʒuːl/',
            category: 'TH',
            promptPt: null,
            contrastHint: null,
            orderIndex: 1,
            attemptsCount: 2,
            lastScore: 84,
            nextReviewAt: '2026-12-03T15:00:00.000Z'
          }
        ],
        phonemeErrors: []
      }
    })
    assert.equal(validJsonBackup.success, true)
    if (validJsonBackup.success) {
      assert.equal(validJsonBackup.data.tables.practiceItems[0]?.fsrsState, 'new')
      assert.equal(validJsonBackup.data.tables.practiceItems[0]?.fsrsStability, 0)
    }

    const unsupportedVersion = DatabaseBackupPayloadSchema.safeParse({
      version: 2,
      exportedAt: '2026-12-01T15:00:00.000Z',
      tables: {
        studySessions: [],
        learningTracks: [],
        lessons: [],
        lessonActivities: [],
        lessonActivityAttempts: [],
        practiceItems: [],
        phonemeErrors: []
      }
    })
    assert.equal(unsupportedVersion.success, false)
  })

  it('validates SaveAiSettingsRequestSchema model and optional fallback IDs', () => {
    assert.equal(
      SaveAiSettingsRequestSchema.safeParse({
        model: 'gemini-3.8-flash',
        fallbackModel: 'gemini-2.5-flash'
      }).success,
      true
    )

    assert.equal(
      SaveAiSettingsRequestSchema.safeParse({
        model: 'gemini-2.5-pro',
        fallbackModel: null
      }).success,
      true
    )

    assert.equal(
      SaveAiSettingsRequestSchema.safeParse({
        model: 'invalid model with spaces',
        fallbackModel: null
      }).success,
      false
    )

    assert.equal(
      GeminiModelInfoSchema.safeParse({
        id: 'gemini-3.8-flash',
        displayName: 'Gemini 3.8 Flash'
      }).success,
      true
    )
  })

  it('validates PomodoroConfigSchema duration and cycle bounds', () => {
    assert.equal(
      PomodoroConfigSchema.safeParse({
        focusMinutes: 25,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        cyclesUntilLongBreak: 4,
        dailyGoalMinutes: 50
      }).success,
      true
    )

    assert.equal(
      PomodoroConfigSchema.safeParse({
        focusMinutes: 2,
        shortBreakMinutes: 5,
        longBreakMinutes: 15,
        cyclesUntilLongBreak: 4,
        dailyGoalMinutes: 50
      }).success,
      false
    )
  })

  it('validates offline seed audio lookup request and response clip schemas', () => {
    assert.equal(
      GetOfflineAudioRequestSchema.safeParse({
        text: 'She figured out the third bug.',
        accent: 'US'
      }).success,
      true
    )

    assert.equal(
      GetOfflineAudioRequestSchema.safeParse({
        text: '   ',
        accent: 'UK'
      }).success,
      false
    )

    assert.equal(
      OfflineAudioClipSchema.safeParse({
        key: 'US-1234567890abcdef',
        bytes: new Uint8Array([82, 73, 70, 70]),
        mimeType: 'audio/wav',
        voiceLabel: 'Gemini Neural US (Kore)'
      }).success,
      true
    )
  })

  it('validates UpdateStatusSchema lifecycle states and download bounds', () => {
    assert.equal(
      UpdateStatusSchema.safeParse({
        state: 'downloading',
        currentVersion: '1.1.0',
        availableVersion: '1.2.0',
        releaseNotes: 'FSRS + Offline Neural Audio',
        downloadPercent: 42,
        errorMessage: null,
        checkedAt: '2026-12-03T00:00:00.000Z'
      }).success,
      true
    )

    assert.equal(
      UpdateStatusSchema.safeParse({
        state: 'downloading',
        currentVersion: '1.1.0',
        availableVersion: '1.2.0',
        releaseNotes: null,
        downloadPercent: 120,
        errorMessage: null,
        checkedAt: null
      }).success,
      false
    )
  })

  it('validates SettingsStatusSchema including non-empty appVersion', () => {
    assert.equal(
      SettingsStatusSchema.safeParse({
        appVersion: '1.2.1',
        hasApiKey: true,
        source: 'safeStorage',
        model: 'gemini-3.8-flash',
        fallbackModel: null,
        modelSource: 'default',
        safeStorageAvailable: true,
        language: 'pt-BR',
        pomodoroConfig: {
          focusMinutes: 25,
          shortBreakMinutes: 5,
          longBreakMinutes: 15,
          cyclesUntilLongBreak: 4,
          dailyGoalMinutes: 50
        }
      }).success,
      true
    )

    assert.equal(
      SettingsStatusSchema.safeParse({
        appVersion: '',
        hasApiKey: false,
        source: 'none',
        model: 'gemini-3.8-flash',
        fallbackModel: null,
        modelSource: 'default',
        safeStorageAvailable: true,
        language: 'en',
        pomodoroConfig: {
          focusMinutes: 25,
          shortBreakMinutes: 5,
          longBreakMinutes: 15,
          cyclesUntilLongBreak: 4,
          dailyGoalMinutes: 50
        }
      }).success,
      false
    )
  })

  it('validates TtsCacheStatsSchema non-negative clip counts and byte totals', () => {
    assert.equal(
      TtsCacheStatsSchema.safeParse({ clipCount: 12, totalBytes: 2457600 }).success,
      true
    )
    assert.equal(
      TtsCacheStatsSchema.safeParse({ clipCount: -1, totalBytes: 0 }).success,
      false
    )
  })

  it('validates Phrase Mode schemas and HasSeedAudioRequestSchema', () => {
    assert.equal(
      PreparePhraseRequestSchema.safeParse({
        sentence: 'I thought through the edge cases before merging.',
        customContextPt: 'Eu analisei os casos extremos antes do merge.'
      }).success,
      true
    )
    assert.equal(PreparePhraseRequestSchema.safeParse({ sentence: 'x' }).success, false)

    assert.equal(
      PreparePhraseResponseSchema.safeParse({
        sentence: 'We need to align on the release checklist.',
        ipa: '/wiː niːd tuː əˈlaɪn ɒn ðə rɪˈliːs ˈtʃɛklɪst/',
        promptPt: 'Precisamos alinhar o checklist da release.',
        contrastHint: 'Atenção ao /ð/ em "the" e à redução de "to".',
        category: 'Work & Releases'
      }).success,
      true
    )

    const savedParsed = SaveCustomPhraseRequestSchema.parse({
      sentence: '  Can you double-check the migration logs? ',
      ipa: '/kæn juː ˈdʌbəl tʃɛk ðə maɪˈɡreɪʃən lɔːɡz/'
    })
    assert.equal(savedParsed.category, 'Custom Phrase')
    assert.equal(savedParsed.activityType, 'pronunciation')

    assert.equal(HasSeedAudioRequestSchema.safeParse({ text: '   ' }).success, false)
    assert.equal(HasSeedAudioRequestSchema.safeParse({ text: 'Hello world' }).success, true)
  })

  it('validates ResolvePhonemeErrorRequestSchema positive integer IDs', () => {
    assert.equal(ResolvePhonemeErrorRequestSchema.safeParse({ id: 1 }).success, true)
    assert.equal(ResolvePhonemeErrorRequestSchema.safeParse({ id: 0 }).success, false)
    assert.equal(ResolvePhonemeErrorRequestSchema.safeParse({ id: -3 }).success, false)
    assert.equal(ResolvePhonemeErrorRequestSchema.safeParse({ id: 1.5 }).success, false)
  })

  it('validates PrepareWordRequestSchema and PrepareWordResponseSchema', () => {
    assert.equal(
      PrepareWordRequestSchema.safeParse({
        word: 'schedule',
        customContextPt: 'como substantivo (cronograma)'
      }).success,
      true
    )
    assert.equal(PrepareWordRequestSchema.safeParse({ word: '   ' }).success, false)
    assert.equal(
      PrepareWordRequestSchema.safeParse({ word: 'a'.repeat(61) }).success,
      false
    )

    assert.equal(
      PrepareWordResponseSchema.safeParse({
        word: 'schedule',
        ipa: '/ˈskɛdʒuːl/',
        syllables: 'SCHED-ule',
        partOfSpeech: 'noun / verb',
        meaningPt: 'cronograma, agendar',
        pronunciationTip: 'Evite adicionar um "i" antes de sc- e pronuncie /sk/ no início.',
        exampleSentence: "Let's review the project schedule before Friday.",
        exampleIpa: '/lɛts rɪˈvjuː ðə ˈprɑːdʒɛkt ˈskɛdʒuːl bɪˈfɔːr ˈfraɪdeɪ/',
        exampleTranslationPt: 'Vamos revisar o cronograma do projeto antes de sexta-feira.',
        category: 'Work & Tech'
      }).success,
      true
    )
  })

  it('validates ExplainDictationRequestSchema and ExplainDictationResponseSchema', () => {
    assert.equal(
      ExplainDictationRequestSchema.safeParse({
        expectedSentence: "I've thought through the schedule.",
        userTranscript: 'I thought the schedule',
        missingWords: ["I've", 'through'],
        wrongWords: ['I']
      }).success,
      true
    )
    assert.equal(
      ExplainDictationRequestSchema.safeParse({
        expectedSentence: 'x',
        userTranscript: ''
      }).success,
      false
    )
    assert.equal(
      ExplainDictationResponseSchema.safeParse({
        explanationPt: 'Em inglês falado, "I\'ve" costuma reduzir para um /v/ muito curto.',
        listeningTipPt: 'Preste atenção à vibração rápida de /v/ antes de "thought".'
      }).success,
      true
    )
  })

  it('validates Phrasebook schemas with default tag and source', () => {
    const parsed = SavePhrasebookItemRequestSchema.parse({
      phrase: '  touch base  '
    })
    assert.equal(parsed.phrase, 'touch base')
    assert.equal(parsed.tag, 'general')
    assert.equal(parsed.source, 'manual')

    assert.equal(SavePhrasebookItemRequestSchema.safeParse({ phrase: '   ' }).success, false)
    assert.equal(DeleteSavedPhraseRequestSchema.safeParse({ id: 5 }).success, true)
    assert.equal(DeleteSavedPhraseRequestSchema.safeParse({ id: 0 }).success, false)
  })

  it('validates SummarizeRoleplayRequestSchema and SummarizeRoleplayResponseSchema', () => {
    assert.equal(
      SummarizeRoleplayRequestSchema.safeParse({
        persona: 'Engineering Manager',
        scenario: 'Daily standup update',
        objectives: ['Share progress', 'Mention blocker'],
        achievedObjectives: ['Share progress'],
        history: [
          { role: 'assistant', content: 'Morning! What is your update?' },
          { role: 'user', content: 'Yesterday I shipped the phrasebook feature.' }
        ],
        durationSeconds: 95
      }).success,
      true
    )

    assert.equal(
      SummarizeRoleplayRequestSchema.safeParse({
        persona: 'Manager',
        scenario: 'Standup',
        objectives: ['Share progress'],
        history: [{ role: 'assistant', content: 'Hi' }]
      }).success,
      false
    )

    assert.equal(
      SummarizeRoleplayResponseSchema.safeParse({
        overallScore: 88,
        summaryPt: 'Boa clareza ao explicar a entrega e os próximos passos.',
        skills: {
          listening: { score: 85, notePt: 'Entendeu bem a pergunta da daily.' },
          speaking: { score: 88, notePt: 'Resposta objetiva e clara.' },
          grammar: { score: 86, notePt: 'Estrutura verbal correta.' },
          vocabulary: { score: 90, notePt: 'Vocabulário técnico adequado.' },
          fluency: { score: 89, notePt: 'Fluxo natural de atualização.' }
        },
        naturalExpressions: [
          {
            phrase: 'I wrapped up the feature yesterday',
            notePt: 'Forma natural de dizer que concluiu uma tarefa.'
          }
        ],
        grammarHighlights: [],
        flaggedPhonemes: [
          {
            word: 'schedule',
            expectedSound: '/ˈskɛdʒuːl/',
            userIssue: 'Evite vogal extra antes de sc-.'
          }
        ]
      }).success,
      true
    )
  })

  it('validates GenerateGuidedListeningRequestSchema and optional voiceVariant in TTS requests', () => {
    const parsed = GenerateGuidedListeningRequestSchema.parse({
      topic: 'Sprint planning call'
    })
    assert.equal(parsed.level, 'B1')
    assert.equal(
      GenerateGuidedListeningRequestSchema.safeParse({ topic: 'hi' }).success,
      false
    )

    assert.equal(
      GetOfflineAudioRequestSchema.safeParse({
        text: 'Hello there',
        accent: 'US',
        voiceVariant: 'alt'
      }).success,
      true
    )
    assert.equal(
      GetOfflineAudioRequestSchema.safeParse({
        text: 'Hello there',
        accent: 'US',
        voiceVariant: 'invalid'
      }).success,
      false
    )
  })

  it('validates SaveListeningDiagnosticRequestSchema bounds and bottleneck enums', () => {
    assert.equal(
      SaveListeningDiagnosticRequestSchema.safeParse({
        setId: 'daily-work-core',
        level: 'A2-B1',
        recognitionScore: 75,
        segmentationScore: 50,
        comprehensionScore: 100,
        speedScore: 45,
        overallScore: 68,
        primaryBottleneck: 'speed',
        speedOutcome: 'speed_bottleneck',
        durationSeconds: 190
      }).success,
      true
    )

    assert.equal(
      SaveListeningDiagnosticRequestSchema.safeParse({
        setId: 'daily-work-core',
        level: 'A2-B1',
        recognitionScore: 120,
        segmentationScore: 50,
        comprehensionScore: 100,
        speedScore: 45,
        overallScore: 68,
        primaryBottleneck: 'speed',
        speedOutcome: 'speed_bottleneck'
      }).success,
      false
    )

    const genDefaults = GenerateListeningDiagnosticRequestSchema.parse({})
    assert.equal(genDefaults.level, 'A2-B1')
    assert.equal(
      GenerateListeningDiagnosticRequestSchema.safeParse({
        topic: 'Tech interview',
        level: 'B1-B2'
      }).success,
      true
    )
    assert.equal(
      GenerateListeningDiagnosticRequestSchema.safeParse({
        level: 'C2'
      }).success,
      false
    )
  })

  it('validates ExplainDictationRequestSchema optional errorCause and dictation Phrasebook source', () => {
    assert.equal(
      ExplainDictationRequestSchema.safeParse({
        expectedSentence: 'Grab this quick cup of coffee.',
        userTranscript: 'Graps this cup of coffee',
        missingWords: ['Grab', 'quick'],
        wrongWords: ['Graps'],
        errorCause: 'segmentation'
      }).success,
      true
    )

    assert.equal(
      ExplainDictationRequestSchema.safeParse({
        expectedSentence: 'Grab this quick cup of coffee.',
        userTranscript: 'Graps this cup of coffee',
        errorCause: 'invalid_cause'
      }).success,
      false
    )

    assert.equal(
      SavePhrasebookItemRequestSchema.safeParse({
        phrase: 'caught up',
        tag: 'listening',
        source: 'dictation'
      }).success,
      true
    )

    assert.equal(
      ReviewPhrasebookAudioRequestSchema.safeParse({ id: 4, rating: 3 }).success,
      true
    )
    assert.equal(
      ReviewPhrasebookAudioRequestSchema.safeParse({ id: 4, rating: 5 }).success,
      false
    )

    assert.equal(
      ActivityAttemptDataSchema.safeParse({
        type: 'listening_comprehension',
        selectedIndices: [0, 1],
        correctCount: 2,
        totalQuestions: 2
      }).success,
      true
    )

    assert.equal(
      GenerateGuidedListeningRequestSchema.safeParse({
        topic: 'Buying coffee',
        level: 'A1'
      }).success,
      true
    )
  })
})
