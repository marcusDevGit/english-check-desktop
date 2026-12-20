import { GoogleGenAI } from '@google/genai'
import { z } from 'zod'
import {
  AnalyzePronunciationResponseSchema,
  CheckGrammarResponseSchema,
  EvaluateOpenQaResponseSchema,
  EvaluateRecallResponseSchema,
  ExplainDictationResponseSchema,
  GeneratedDrillsPayloadSchema,
  GeneratedLessonSchema,
  GeneratedTrackSchema,
  GuidedListeningSessionSchema,
  ListeningDiagnosticSetSchema,
  PreparePhraseResponseSchema,
  PrepareWordResponseSchema,
  RoleplayTurnResponseSchema,
  SummarizeRoleplayResponseSchema,
  computeListeningIndependencePct,
  normalizeAndValidateDiagnosticSet,
  normalizeListeningCheck,
  type AnalyzePronunciationRequest,
  type AnalyzePronunciationResponse,
  type AppLanguage,
  type CheckGrammarRequest,
  type CheckGrammarResponse,
  type EvaluateOpenQaRequest,
  type EvaluateOpenQaResponse,
  type EvaluateRecallRequest,
  type EvaluateRecallResponse,
  type ExplainDictationRequest,
  type ExplainDictationResponse,
  type GeminiModelInfo,
  type GenerateCustomTrackRequest,
  type GenerateGuidedListeningRequest,
  type GenerateListeningDiagnosticRequest,
  type GeneratedTrack,
  type GuidedListeningLevel,
  type GuidedListeningSession,
  type ListeningDiagnosticSet,
  type PhonemeError,
  type PreparePhraseRequest,
  type PreparePhraseResponse,
  type PrepareWordRequest,
  type PrepareWordResponse,
  type RoleplayTurnRequest,
  type RoleplayTurnResponse,
  type SummarizeRoleplayRequest,
  type SummarizeRoleplayResponse
} from '../../shared/ipc-contracts'
import {
  formatGeminiError,
  normalizeAudioMimeType,
  parseJsonResponse,
  sanitizeGeminiResponseSchema,
  withModelFallback
} from './ai-utils'
import {
  getAppLanguage,
  getGeminiApiKey,
  getGeminiModelConfig
} from './settings-store'

async function getAiClient(): Promise<{
  client: GoogleGenAI
  model: string
  fallbackModel: string | null
  language: AppLanguage
}> {
  const language = getAppLanguage()
  const apiKey = await getGeminiApiKey()
  if (!apiKey) {
    throw new Error(
      language === 'pt-BR'
        ? 'Gemini API Key não configurada. Clique na engrenagem (Configurações) para salvar sua chave.'
        : 'Gemini API Key not configured. Open Studio Settings (gear icon) to save your key securely.'
    )
  }
  const { model, fallbackModel } = getGeminiModelConfig()
  return {
    client: new GoogleGenAI({ apiKey }),
    model,
    fallbackModel,
    language
  }
}

async function generateStructuredJson<T>(options: {
  contents: Parameters<GoogleGenAI['models']['generateContent']>[0]['contents']
  temperature: number
  schema: z.ZodType<T>
  responseJsonSchema?: unknown
}): Promise<T> {
  const { client, model, fallbackModel, language } = await getAiClient()
  let lastAttemptedModel = model

  const sanitizedSchema =
    options.responseJsonSchema !== undefined
      ? sanitizeGeminiResponseSchema(options.responseJsonSchema)
      : undefined

  try {
    const { value: response } = await withModelFallback({
      primaryModel: model,
      fallbackModel,
      execute: (targetModel) => {
        lastAttemptedModel = targetModel
        return client.models.generateContent({
          model: targetModel,
          contents: options.contents,
          config: {
            responseMimeType: 'application/json',
            temperature: options.temperature,
            ...(sanitizedSchema !== undefined
              ? { responseJsonSchema: sanitizedSchema }
              : {})
          }
        })
      }
    })

    const parsed = parseJsonResponse(response.text)
    return options.schema.parse(parsed)
  } catch (error) {
    throw formatGeminiError(error, language, lastAttemptedModel)
  }
}

function isSupportedTextOrAudioModel(id: string, supportedActions?: string[]): boolean {
  const lower = id.toLowerCase()
  if (!lower.includes('gemini')) return false
  if (
    lower.includes('embedding') ||
    lower.includes('imagen') ||
    lower.includes('veo') ||
    lower.includes('aqa') ||
    lower.includes('tts')
  ) {
    return false
  }
  if (!supportedActions || supportedActions.length === 0) {
    return true
  }
  return supportedActions.includes('generateContent')
}

export async function listAvailableGeminiModels(): Promise<GeminiModelInfo[]> {
  const { client, language } = await getAiClient()

  try {
    const pager = await client.models.list({
      config: { queryBase: true, pageSize: 50 }
    })

    const byId = new Map<string, GeminiModelInfo>()
    for await (const entry of pager) {
      const cleanId = (entry.name ?? '').replace(/^models\//, '').trim()
      if (!cleanId || !isSupportedTextOrAudioModel(cleanId, entry.supportedActions)) {
        continue
      }
      if (!byId.has(cleanId)) {
        byId.set(cleanId, {
          id: cleanId,
          displayName: entry.displayName?.trim() || cleanId
        })
      }
      if (byId.size >= 50) break
    }

    return Array.from(byId.values()).sort((a, b) =>
      b.id.localeCompare(a.id, undefined, { numeric: true })
    )
  } catch (error) {
    throw formatGeminiError(error, language)
  }
}

export async function analyzePronunciation(
  input: AnalyzePronunciationRequest
): Promise<AnalyzePronunciationResponse> {
  const language = getAppLanguage()
  const cleanMimeType = normalizeAudioMimeType(input.mimeType)
  const audioBase64 = Buffer.from(input.audio).toString('base64')

  const accentLabel =
    input.accent === 'UK' ? 'British English (RP)' : 'American English (General US)'

  const feedbackLangInstruction =
    language === 'pt-BR'
      ? 'Write ALL explanatory feedback fields ("fluencyNote", "words[].note", "articulatoryTip", and "flaggedPhonemes[].userIssue") in clear, simple Brazilian Portuguese (pt-BR) suitable for a beginner-to-intermediate learner. Keep "words[].word" as the original English word and IPA symbols intact.'
      : 'Write all feedback fields in clear English.'

  const prompt = `You are a strict English phonetics coach evaluating a Brazilian Portuguese (PT-BR) speaker.
Target sentence: "${input.targetText}"
Target accent: ${accentLabel}
${feedbackLangInstruction}

Listen carefully to the attached audio recording and evaluate every word in the target sentence.
Detect L1 Portuguese interference (e.g., substituting /t/, /d/, /f/, or /s/ for /θ/ and /ð/; adding an extra /ɪd/ vowel syllable on voiceless -ed endings like "worked" /kt/; swapping /h/ and /r/; vowel length errors like /iː/ vs /ɪ/; word stress shifts).

Return ONLY a valid JSON object matching this exact TypeScript structure:
{
  "overallScore": number (0-100),
  "fluencyNote": string (2-4 word summary),
  "words": [
    {
      "word": string,
      "status": "accurate" | "stress_issue" | "mispronounced",
      "score": number (0-100),
      "ipaExpected": string (optional IPA),
      "note": string (optional brief issue note)
    }
  ],
  "articulatoryTip": string (2-3 concise, practical sentences explaining tongue/lip/voicing adjustments for the worst flagged phoneme),
  "flaggedPhonemes": [
    {
      "word": string,
      "expectedSound": string (e.g. "/θ/", "-ed /t/"),
      "userIssue": string
    }
  ]
}`

  return generateStructuredJson({
    contents: [
      {
        inlineData: {
          data: audioBase64,
          mimeType: cleanMimeType
        }
      },
      prompt
    ],
    temperature: 0.2,
    schema: AnalyzePronunciationResponseSchema
  })
}

export async function checkWriting(
  input: CheckGrammarRequest
): Promise<CheckGrammarResponse> {
  const language = getAppLanguage()

  const contextLabelMap: Record<CheckGrammarRequest['context'], string> = {
    email: 'Professional Email',
    work_tech: 'Engineering / Workplace Slack or Documentation',
    conversation: 'Everyday Natural Conversation',
    academic: 'Academic / Formal Writing'
  }

  const feedbackLangInstruction =
    language === 'pt-BR'
      ? 'Keep "correctedText" and "naturalAlternatives[].text" in natural English, while writing "naturalAlternatives[].label", "explanations[].rule", and "explanations[].detail" in clear, didactic Brazilian Portuguese (pt-BR).'
      : 'Write all explanations and labels in clear English.'

  const prompt = `You are a senior English writing coach helping a Brazilian Portuguese (PT-BR) speaker write natural, idiomatic English.
Context: ${contextLabelMap[input.context]}
${feedbackLangInstruction}
User draft:
"""
${input.text}
"""

Fix grammatical mistakes, unnatural phrasing, and Portuguese-to-English literal translations (e.g., "since two days ago" -> "for two days", "thinking to do" -> "thinking of doing").

Return ONLY a valid JSON object matching this exact TypeScript structure:
{
  "naturalnessScore": number (0-100),
  "correctedText": string,
  "naturalAlternatives": [
    { "label": string, "text": string }
  ],
  "explanations": [
    { "rule": string (short title), "detail": string (concise 1-2 sentence explanation) }
  ]
}`

  return generateStructuredJson({
    contents: prompt,
    temperature: 0.3,
    schema: CheckGrammarResponseSchema
  })
}

export async function evaluateActiveRecall(
  input: EvaluateRecallRequest
): Promise<EvaluateRecallResponse> {
  const language = getAppLanguage()
  const feedbackLang =
    language === 'pt-BR'
      ? 'Write "feedback" and "grammarNote" in clear, encouraging Brazilian Portuguese (pt-BR). Keep "betterPhrasing" in natural English.'
      : 'Write all fields in clear English.'

  const prompt = `You are an English coach evaluating an Active Recall (PT-BR -> EN) translation/speaking attempt.
Original Portuguese intention: "${input.promptPt}"
Reference English sentence: "${input.expectedEnglish}"
Learner's English attempt: "${input.userAnswer}"
${feedbackLang}

Evaluate if the learner accurately conveyed the Portuguese meaning in natural English (even if they used valid synonyms instead of the exact reference sentence).

Return ONLY valid JSON:
{
  "score": number (0-100),
  "isMeaningAccurate": boolean,
  "feedback": string (1-2 concise sentences),
  "betterPhrasing": string (the most natural English version preserving their intent),
  "grammarNote": string (concise tip on any error or why their phrasing works)
}`

  return generateStructuredJson({
    contents: prompt,
    temperature: 0.25,
    schema: EvaluateRecallResponseSchema
  })
}

export async function generateCustomDrills(
  topErrors: PhonemeError[],
  count: number
): Promise<
  Array<{
    sentence: string
    ipa: string
    category: string
    promptPt: string
    contrastHint: string
    activityType: 'pronunciation' | 'minimal_pair'
  }>
> {
  const errorContext =
    topErrors.length > 0
      ? topErrors
          .slice(0, 5)
          .map(
            (e) =>
              `- Word "${e.word}" (expected ${e.expectedSound}, issue: ${e.userIssue}, ${e.occurrences}x)`
          )
          .join('\n')
      : '- Common Brazilian Portuguese L1 targets: /θ/, /ð/, voiceless -ed /t/, vowel contrast /iː/ vs /ɪ/, initial /h/ vs /r/'

  const prompt = `Create ${count} fresh, practical English practice sentences for a Brazilian Portuguese (PT-BR) learner, specifically targeting these phoneme hotspots:
${errorContext}

Write "promptPt" (natural Brazilian Portuguese translation) and "contrastHint" (short PT-BR coaching hint) in Brazilian Portuguese.
Write "sentence", "ipa" (General US IPA), and "category" (concise label, e.g. "AI Drill • /θ/ & -ed") cleanly.

Return ONLY valid JSON:
{
  "drills": [
    {
      "sentence": string (8-16 words, natural spoken English),
      "ipa": string,
      "category": string,
      "promptPt": string,
      "contrastHint": string,
      "activityType": "pronunciation" | "minimal_pair"
    }
  ]
}`

  const payload = await generateStructuredJson({
    contents: prompt,
    temperature: 0.7,
    schema: GeneratedDrillsPayloadSchema
  })
  return payload.drills
}

export async function evaluateOpenQa(
  input: EvaluateOpenQaRequest
): Promise<EvaluateOpenQaResponse> {
  const language = getAppLanguage()
  const base64Audio = Buffer.from(input.audio).toString('base64')
  const mimeType = normalizeAudioMimeType(input.mimeType)
  const feedbackLang =
    language === 'pt-BR'
      ? 'Write "feedback" in encouraging, concise Brazilian Portuguese (pt-BR). Keep "transcript", "coveredTopics", "missingTopics", and "improvedAnswer" in natural English.'
      : 'Write all fields in clear English.'

  const prompt = `You are an English speaking coach evaluating an Open Q&A audio response from a Brazilian Portuguese (PT-BR) learner at CEFR ${input.level}.
Question asked: "${input.question}"
Expected topics to cover:
${input.expectedTopics.map((topic, index) => `${index + 1}. ${topic}`).join('\n')}

${feedbackLang}

Listen carefully to the learner's recorded English speech:
1. Transcribe accurately what they said in "transcript".
2. Evaluate topic coverage, fluency, clarity, and natural phrasing.
3. Map each expected topic verbatim into either "coveredTopics" or "missingTopics".
4. Provide an authentic CEFR ${input.level} "improvedAnswer" (2-4 sentences).

Return ONLY valid JSON:
{
  "score": number (0-100),
  "transcript": string,
  "coveredTopics": string[],
  "missingTopics": string[],
  "feedback": string,
  "improvedAnswer": string
}`

  return generateStructuredJson({
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              data: base64Audio,
              mimeType
            }
          }
        ]
      }
    ],
    temperature: 0.3,
    schema: EvaluateOpenQaResponseSchema
  })
}

export async function evaluateRoleplayTurn(
  input: RoleplayTurnRequest
): Promise<RoleplayTurnResponse> {
  const language = getAppLanguage()
  const isPt = language === 'pt-BR'
  const feedbackLang = isPt
    ? 'Write "turnFeedback" as 1-2 short coaching sentences in Brazilian Portuguese (pt-BR). Keep "userTranscript" and "assistantReply" in natural conversational English.'
    : 'Write all fields in clear English.'

  const historyText = input.history
    .map((msg) => `${msg.role === 'assistant' ? 'Persona' : 'Learner'}: ${msg.content}`)
    .join('\n')

  const listeningCheckInstruction = input.activeListeningMode
    ? `5. Active Listening Mode is ON. Also return "listeningCheck" — a quick 1-question listening comprehension check about YOUR NEW "assistantReply" (what you just asked, requested, or informed) so the learner can verify comprehension before reading captions:
   - "questionPt": 1 short question in ${isPt ? 'Brazilian Portuguese (pt-BR)' : 'clear English'} about "assistantReply".
   - "options": array of EXACTLY 3 short distinct answer options in ${isPt ? 'Brazilian Portuguese (pt-BR)' : 'clear English'} (1 accurate, 2 plausible distractors).
   - "correctIndex": integer 0, 1, or 2 pointing to the accurate option.`
    : ''

  const listeningCheckShape = input.activeListeningMode
    ? `,
  "listeningCheck": {
    "questionPt": string,
    "options": [string, string, string],
    "correctIndex": 0 | 1 | 2
  }`
    : ''

  const prompt = `You are roleplaying in English as: ${input.persona}
Scenario: ${input.scenario}
Verifiable Objectives:
${input.objectives.map((obj, idx) => `${idx + 1}. ${obj}`).join('\n')}

Conversation so far:
${historyText}
${input.userMessage ? `Learner's latest message: "${input.userMessage}"` : "Learner's latest message is in the attached audio recording."}

${feedbackLang}

Instructions:
1. Output what the learner said/wrote in "userTranscript" (faithful transcript if audio was attached, or cleaned userMessage if text).
2. Reply naturally in character as the persona in "assistantReply" (2-3 conversational sentences advancing the scenario or wrapping up cleanly if all objectives are achieved).
3. In "achievedObjectives", list the EXACT strings from the Objectives list above that the learner has satisfied across the conversation so far (including this turn).
4. Give a concise coaching tip on naturalness/pronunciation/grammar in "turnFeedback" and a realistic "suggestedScore" (0-100) reflecting clarity and objective progress.
${listeningCheckInstruction}

Return ONLY valid JSON:
{
  "userTranscript": string,
  "assistantReply": string,
  "achievedObjectives": string[],
  "turnFeedback": string,
  "suggestedScore": number${listeningCheckShape}
}`

  const parts: Array<
    { text: string } | { inlineData: { data: string; mimeType: string } }
  > = [{ text: prompt }]

  if (input.audio && input.mimeType) {
    parts.push({
      inlineData: {
        data: Buffer.from(input.audio).toString('base64'),
        mimeType: normalizeAudioMimeType(input.mimeType)
      }
    })
  }

  const parsed = await generateStructuredJson({
    contents: [{ role: 'user', parts }],
    temperature: 0.45,
    schema: RoleplayTurnResponseSchema
  })

  return {
    ...parsed,
    listeningCheck: input.activeListeningMode
      ? normalizeListeningCheck(parsed.listeningCheck)
      : undefined
  }
}

const CustomTrackAiPayloadSchema = z.object({
  titlePt: z.string().trim().min(3).max(180),
  titleEn: z.string().trim().min(3).max(180),
  descriptionPt: z.string().trim().min(5).max(500),
  descriptionEn: z.string().trim().min(5).max(500),
  category: z.string().trim().min(2).max(60),
  lesson: GeneratedLessonSchema.omit({ slug: true })
})

export async function generateCustomTrackFromContent(
  input: GenerateCustomTrackRequest
): Promise<GeneratedTrack> {
  const responseSchema = z.toJSONSchema(CustomTrackAiPayloadSchema)
  const slugBase = `custom-${Date.now().toString(36)}`

  const prompt = `You are an expert ESL curriculum designer for Brazilian Portuguese (PT-BR) native speakers.
Transform the user's pasted English article, technical notes, or podcast transcript below into ONE complete, cohesive CEFR ${input.level} learning track with 1 rich 5-step lesson based directly on the vocabulary, ideas, and situations in the source material.
${input.titleHint ? `Optional user title hint: "${input.titleHint}"` : ''}

Source Content:
"""
${input.sourceText}
"""

Requirements:
1. Extract 3 to 5 high-value chunks/phrasal verbs/terms directly from the source content for "lesson.cheatSheet" with accurate US IPA, Portuguese translation ("meaningPt"), and a realistic example.
2. Create EXACTLY 5 activities in "lesson.activities" ordered strictly 1..5:
   - stepOrder 1: payload.type = "shadowing" (key sentence adapted from the material, US IPA, Portuguese translation, and concrete PT-BR phoneticsTip).
   - stepOrder 2: payload.type = "listening_repeat" (spoken phrasing related to the topic + connectedSpeechNote + PT-BR contextHint).
   - stepOrder 3: payload.type = "open_qa" (open discussion question tied to the material, ptContext, suggestedSeconds: 20, 3 expectedTopics, 3 starterChips).
   - stepOrder 4: payload.type = "micro_writing" (realistic Slack/email prompt applying ideas from the source content, 2-4 targetExpressions, 3 starterChips, sampleAnswer).
   - stepOrder 5: payload.type = "roleplay" (realistic persona discussing the content topic with openingLine, 3 verifiable objectives, 3 starterChips, maxTurns: 4).
3. Write Portuguese explanations cleanly in Brazilian Portuguese (pt-BR) and English lines cleanly at CEFR ${input.level}.`

  const parsed = await generateStructuredJson({
    contents: prompt,
    temperature: 0.6,
    responseJsonSchema: responseSchema,
    schema: CustomTrackAiPayloadSchema
  })

  const expectedOrder = [
    'shadowing',
    'listening_repeat',
    'open_qa',
    'micro_writing',
    'roleplay'
  ] as const
  const sortedActivities = [...parsed.lesson.activities].sort(
    (a, b) => a.stepOrder - b.stepOrder
  )
  for (let idx = 0; idx < expectedOrder.length; idx++) {
    if (
      sortedActivities[idx]?.payload.type !== expectedOrder[idx] ||
      sortedActivities[idx]?.stepOrder !== idx + 1
    ) {
      throw new Error('Generated lesson activities did not match expected 5-step order.')
    }
  }

  return GeneratedTrackSchema.parse({
    slug: slugBase,
    level: input.level,
    category: parsed.category,
    titlePt: parsed.titlePt,
    titleEn: parsed.titleEn,
    descriptionPt: parsed.descriptionPt,
    descriptionEn: parsed.descriptionEn,
    orderIndex: 99,
    lessons: [
      {
        ...parsed.lesson,
        slug: `${slugBase}-lesson-1`,
        activities: sortedActivities
      }
    ]
  })
}

export async function preparePhraseForPractice(
  input: PreparePhraseRequest
): Promise<PreparePhraseResponse> {
  const normalizedSentence = input.sentence.trim().replace(/\s+/g, ' ')
  const responseSchema = z.toJSONSchema(PreparePhraseResponseSchema)
  const customContextNote = input.customContextPt?.trim()
    ? `User's Portuguese meaning/context note (preserve or refine naturally): "${input.customContextPt.trim()}"`
    : 'Translate naturally into idiomatic Brazilian Portuguese (pt-BR).'

  const prompt = `You are a General American (US) English phonetics coach for Brazilian Portuguese (PT-BR) speakers.
Prepare this free-form English phrase for pronunciation practice:
Phrase: "${normalizedSentence}"
${customContextNote}

Requirements:
1. "sentence": Clean punctuation/capitalization only if clearly missing, preserving the user's exact wording and intended US English phrasing.
2. "ipa": Accurate General American (General US) IPA transcription wrapped in slashes (/.../).
3. "promptPt": Concise, natural Brazilian Portuguese translation/meaning for the card prompt.
4. "contrastHint": 1-2 short sentences in Brazilian Portuguese (pt-BR) highlighting key articulatory traps or connected speech (linking, flap /ɾ/, /θ/-/ð/, dark /ɫ/, vowel length, word stress) for a Brazilian speaker.
5. "category": Short 1-3 word English topic/phonetics category tag (e.g. "Connected Speech", "Work & Meetings", "TH & Consonants", "Everyday US", "Custom Phrase").`

  const parsed = await generateStructuredJson({
    contents: prompt,
    temperature: 0.25,
    responseJsonSchema: responseSchema,
    schema: PreparePhraseResponseSchema
  })

  return {
    ...parsed,
    sentence: parsed.sentence.trim() || normalizedSentence
  }
}

export async function prepareWordForPractice(
  input: PrepareWordRequest
): Promise<PrepareWordResponse> {
  const normalizedWord = input.word.trim().replace(/\s+/g, ' ')
  const responseSchema = z.toJSONSchema(PrepareWordResponseSchema)
  const customContextNote = input.customContextPt?.trim()
    ? `User's Portuguese meaning/context note (use this exact sense for pronunciation and example): "${input.customContextPt.trim()}"`
    : 'Choose the most common everyday/workplace General American English meaning.'

  const prompt = `You are a General American (US) English phonetics coach for Brazilian Portuguese (PT-BR) speakers.
Prepare this English vocabulary word (or short expression) for focused pronunciation practice:
Word: "${normalizedWord}"
${customContextNote}

Requirements:
1. "word": Clean standard English spelling of the target word/expression (preserve casing only if proper noun).
2. "ipa": Accurate General American (General US) IPA transcription of the word wrapped in slashes (/.../).
3. "syllables": Syllable breakdown with the primary stressed syllable in UPPERCASE separated by hyphens (e.g., "SCHED-ule", "through-OUT", "en-tre-pre-NEUR").
4. "partOfSpeech": Concise English grammatical class (e.g., "noun", "verb", "adjective", "noun / verb").
5. "meaningPt": Concise, natural Brazilian Portuguese translation/meaning (1-6 words).
6. "pronunciationTip": 1-2 short sentences in Brazilian Portuguese (pt-BR) explaining the main pronunciation trap for Brazilians (silent letters, word stress, schwa /ə/, flap /ɾ/, /θ/-/ð/, dark /ɫ/, avoiding epenthetic vowels).
7. "exampleSentence": One short, natural General American English sentence (6-14 words) clearly using the target word in context.
8. "exampleIpa": Accurate General American (General US) IPA transcription of "exampleSentence" wrapped in slashes (/.../).
9. "exampleTranslationPt": Natural Brazilian Portuguese translation of "exampleSentence".
10. "category": Short 1-3 word English topic/phonetics category tag (e.g., "Vocabulary", "Word Stress", "TH & Consonants", "Work & Tech").`

  const parsed = await generateStructuredJson({
    contents: prompt,
    temperature: 0.25,
    responseJsonSchema: responseSchema,
    schema: PrepareWordResponseSchema
  })

  return {
    ...parsed,
    word: parsed.word.trim() || normalizedWord
  }
}

export async function explainDictationMistakes(
  input: ExplainDictationRequest
): Promise<ExplainDictationResponse> {
  const responseSchema = z.toJSONSchema(ExplainDictationResponseSchema)
  const missingList =
    input.missingWords.length > 0 ? input.missingWords.join(', ') : 'none'
  const wrongList =
    input.wrongWords.length > 0 ? input.wrongWords.join(', ') : 'none'

  const causeLabels: Record<NonNullable<ExplainDictationRequest['errorCause']>, string> = {
    unknown_word: 'The learner reported an unknown vocabulary word.',
    auditory_recognition:
      'The learner knows the words in writing, but failed to recognize their spoken General US pronunciation.',
    segmentation:
      'The learner recognized words individually, but struggled to segment connected speech / word boundaries.',
    meaning_comprehension:
      'The learner transcribed the words, yet struggled to grasp the real-time idiomatic meaning of the phrase.'
  }
  const causeContext = input.errorCause
    ? `Self-identified listening bottleneck: ${causeLabels[input.errorCause]}`
    : ''

  const prompt = `You are a General American (US) English listening & connected-speech coach for Brazilian Portuguese (PT-BR) speakers.
The user did a blind listening dictation drill (General US audio).

Expected sentence: "${input.expectedSentence}"
User transcript: "${input.userTranscript}"
Missed/substituted expected words: ${missingList}
Extra/wrong words typed: ${wrongList}
${causeContext}

Requirements (respond in Brazilian Portuguese, pt-BR):
1. "explanationPt": 2-3 concise sentences explaining WHY the user likely misheard or missed those words in spoken General US English (focus on connected speech, contractions like 'd/'ve/'ll, weak forms like to/for/of/the, flap /ɾ/, elision of final -ed/-t/-d, or linking between words; tailor to the self-identified bottleneck when provided).
2. "listeningTipPt": 1 short actionable listening cue in pt-BR for the next time they replay this sentence.`

  return generateStructuredJson({
    contents: prompt,
    temperature: 0.25,
    responseJsonSchema: responseSchema,
    schema: ExplainDictationResponseSchema
  })
}

export async function summarizeRoleplaySession(
  input: SummarizeRoleplayRequest
): Promise<SummarizeRoleplayResponse> {
  const language = getAppLanguage()
  const feedbackLangLabel =
    language === 'pt-BR' ? 'Brazilian Portuguese (pt-BR)' : 'clear English'
  const responseSchema = z.toJSONSchema(SummarizeRoleplayResponseSchema)
  const transcriptText = input.history
    .map((m) => `${m.role === 'assistant' ? 'Interlocutor' : 'Learner'}: ${m.content}`)
    .join('\n')

  const listeningMetricsContext = input.activeListeningMetrics?.enabled
    ? `Active Listening Mode telemetry (audio-first, captions hidden by default):
- Assistant turns: ${input.activeListeningMetrics.totalAssistantTurns}
- Turns where learner revealed captions before replying: ${input.activeListeningMetrics.revealedBeforeReplyingCount} (${computeListeningIndependencePct(input.activeListeningMetrics)}% audio-only independence)
- Quick comprehension checkpoints answered correctly: ${input.activeListeningMetrics.checkpointsCorrect}/${input.activeListeningMetrics.checkpointsTotal}`
    : 'Active Listening Mode: OFF (captions were visible during the conversation; evaluate Listening strictly from how accurately the learner understood and addressed each interlocutor turn).'

  const prompt = `You are a General American (US) English conversation & interview coach for Brazilian Portuguese (PT-BR) speakers.
Evaluate this completed free-form roleplay conversation and produce a concise coaching report with 5 INDEPENDENT skill indicators.

Interlocutor persona: ${input.persona}
Scenario: ${input.scenario}
Objectives: ${input.objectives.join(' | ')}
Achieved objectives: ${input.achievedObjectives.join(' | ') || 'none'}
${listeningMetricsContext}

Conversation transcript:
${transcriptText}

Requirements (write all explanatory notes in ${feedbackLangLabel}):
1. "overallScore": Fair 0-100 pedagogical estimate reflecting the full session.
2. "summaryPt": 2-3 encouraging, concrete sentences summarizing strengths and next focus area.
3. "skills": Evaluate EACH of the 5 dimensions INDEPENDENTLY with its own "score" (0-100) and concise 1-2 sentence "notePt" (do NOT assign identical scores lazily — a learner can understand well yet struggle with grammar or vocabulary):
   - "listening": Comprehension of what the interlocutor asked, requested, or implied (calibrated by Active Listening Mode checkpoints and caption independence when enabled).
   - "speaking": Clarity, directness, and task/objective fulfillment in the learner's responses.
   - "grammar": Sentence structure, verb tenses, prepositions, and Brazilian Portuguese L1 interference.
   - "vocabulary": Precision, appropriateness, and idiomatic variety for this scenario.
   - "fluency": Conversational continuity, natural transitions, and flow across turns.
4. "naturalExpressions": 2-4 useful General US expressions/phrases directly relevant to this scenario (either strong phrases the learner used or idiomatic upgrades they can save to their Phrasebook), each with "phrase" (English) and "notePt" (short meaning/usage).
5. "grammarHighlights": Up to 3 specific learner utterances that can be phrased more naturally ("original", "improved", "tipPt"). Return an empty array if the learner's English was already clean.
6. "flaggedPhonemes": Up to 3 challenging English words from the learner's turns that Brazilian speakers commonly mispronounce in this context (with "word", "expectedSound" General US IPA, and "userIssue" short coaching note). Return empty array if none stand out.`

  return generateStructuredJson({
    contents: prompt,
    temperature: 0.3,
    responseJsonSchema: responseSchema,
    schema: SummarizeRoleplayResponseSchema
  })
}

export async function generateGuidedListeningSession(
  input: GenerateGuidedListeningRequest
): Promise<GuidedListeningSession> {
  const responseSchema = z.toJSONSchema(GuidedListeningSessionSchema)
  const slug = `ai-${Date.now().toString(36)}`

  const prompt = `You are a General American (US) English listening comprehension coach for Brazilian Portuguese (PT-BR) learners.
Create a realistic, short spoken General US dialogue for a Guided Listening session focused on speech segmentation (chunking) and connected speech.

Topic: "${input.topic}"
Target CEFR Level: ${input.level}

Requirements:
1. "id": "${slug}".
2. "titlePt" & "titleEn": Short, natural titles in Brazilian Portuguese and English.
3. "level": "${input.level}".
4. "tag": One short snake_case tag ("work_tech", "meetings", "travel", "general", or "vocabulary").
5. "contextPt": 1-2 short sentences in pt-BR setting the scene WITHOUT spoiling the dialogue details.
6. "keyExpressions": Exactly 3 useful expressions/chunks that appear inside the dialogue, with concise pt-BR meanings.
7. "turns": 4 to 6 short, natural spoken turns alternating between two speakers ("Speaker 1" with voiceVariant "default", "Speaker 2" with voiceVariant "alt"). Keep each turn 1-2 natural spoken sentences (under 24 words) using realistic General US contractions/linking. For each turn:
   - "translationPt": Natural pt-BR translation.
   - "connectedSpeechNotePt": 1 short pt-BR tip highlighting linking, weak forms, flap /ɾ/, or contractions in that turn.
   - "chunks": Split the ENTIRE turn sequentially into 2 to 5 meaningful spoken chunks (e.g., "I was gonna" / "call you" / "but I got caught up" / "at work"), each with "meaningPt" and optional short "reductionNote" in pt-BR.
8. "mainIdeaQuestion": 1 multiple-choice question testing overall comprehension (4 English options, correctIndex 0-3, explanationPt in pt-BR).
9. "detailQuestions": Exactly 2 multiple-choice questions testing specific details mentioned in the dialogue (3-4 English options each, correctIndex within bounds, explanationPt in pt-BR).`

  const parsed = await generateStructuredJson({
    contents: prompt,
    temperature: 0.45,
    responseJsonSchema: responseSchema,
    schema: GuidedListeningSessionSchema
  })

  const clampQuestionIndex = (
    q: GuidedListeningSession['mainIdeaQuestion']
  ): GuidedListeningSession['mainIdeaQuestion'] => ({
    ...q,
    correctIndex: Math.min(Math.max(0, q.correctIndex), q.options.length - 1)
  })

  return {
    ...parsed,
    id: slug,
    level: input.level,
    mainIdeaQuestion: clampQuestionIndex(parsed.mainIdeaQuestion),
    detailQuestions: parsed.detailQuestions.map(clampQuestionIndex)
  }
}

export async function createGuidedListeningFromAudio(input: {
  audio: Uint8Array
  mimeType: string
  fileName: string
  level: GuidedListeningLevel
  topicHint?: string
}): Promise<GuidedListeningSession> {
  const responseSchema = z.toJSONSchema(GuidedListeningSessionSchema)
  const slug = `imported-${Date.now().toString(36)}`
  const base64Audio = Buffer.from(input.audio).toString('base64')
  const cleanMimeType = normalizeAudioMimeType(input.mimeType)
  const topicContext = input.topicHint?.trim()
    ? `Optional learner context hint: "${input.topicHint.trim()}".`
    : ''

  const prompt = `You are an English listening comprehension specialist for Brazilian Portuguese (PT-BR) learners.
Listen carefully to the attached REAL human English audio recording ("${input.fileName}") and transform it into a structured Guided Listening study session.
${topicContext}

Requirements:
1. "id": "${slug}".
2. "titlePt" & "titleEn": Short, natural titles describing what the recording is about (PT-BR and EN).
3. "level": "${input.level}".
4. "tag": One short snake_case tag ("work_tech", "meetings", "travel", "general", or "vocabulary").
5. "contextPt": 1-2 short sentences in pt-BR setting the scene WITHOUT spoiling the specific details tested in the questions.
6. "keyExpressions": 3 useful expressions/chunks that ACTUALLY appear in the attached audio, with concise pt-BR meanings.
7. "turns": Transcribe the spoken English faithfully into 3 to 8 sequential segments (turns). Use "Speaker 1" (voiceVariant "default") and "Speaker 2" (voiceVariant "alt") if there are multiple speakers, or split a monologue into 3 to 6 coherent sequential parts labeled "Speaker 1" (voiceVariant "default"). For EVERY segment:
   - "text": Faithful verbatim English transcript of that segment (under 350 characters).
   - "translationPt": Natural Brazilian Portuguese translation.
   - "connectedSpeechNotePt": 1 short pt-BR tip highlighting actual reductions, linking, stress, or fast transitions heard in this recording.
   - "chunks": Split the ENTIRE segment sequentially into 2 to 6 meaningful spoken chunks, each with "meaningPt" and optional short "reductionNote" in pt-BR.
8. "mainIdeaQuestion": 1 multiple-choice question testing overall comprehension of the audio (4 English options, valid 0-3 correctIndex, explanationPt in pt-BR).
9. "detailQuestions": Exactly 2 multiple-choice questions testing concrete details spoken in the audio (3-4 English options each, valid correctIndex, explanationPt in pt-BR).`

  const parsed = await generateStructuredJson({
    contents: [
      {
        role: 'user',
        parts: [
          { text: prompt },
          {
            inlineData: {
              data: base64Audio,
              mimeType: cleanMimeType
            }
          }
        ]
      }
    ],
    temperature: 0.25,
    responseJsonSchema: responseSchema,
    schema: GuidedListeningSessionSchema
  })

  const clampQuestionIndex = (
    q: GuidedListeningSession['mainIdeaQuestion']
  ): GuidedListeningSession['mainIdeaQuestion'] => ({
    ...q,
    correctIndex: Math.min(Math.max(0, q.correctIndex), q.options.length - 1)
  })

  return {
    ...parsed,
    id: slug,
    level: input.level,
    mainIdeaQuestion: clampQuestionIndex(parsed.mainIdeaQuestion),
    detailQuestions: parsed.detailQuestions.map(clampQuestionIndex)
  }
}

export async function generateListeningDiagnosticBattery(
  input: GenerateListeningDiagnosticRequest
): Promise<ListeningDiagnosticSet> {
  const responseSchema = z.toJSONSchema(ListeningDiagnosticSetSchema)
  const slug = `ai-diag-${Date.now().toString(36)}`
  const topicNote = input.topic?.trim()
    ? `Theme/Context requested by learner: "${input.topic.trim()}".`
    : 'Choose a realistic everyday, workplace, travel, or tech conversation theme in General American English.'

  const prompt = `You are a General American (US) English listening comprehension specialist designing a 4-dimension Listening Diagnostic battery for a Brazilian Portuguese (PT-BR) learner.

Target Level: ${input.level}
${topicNote}

Create ONE complete diagnostic battery with 4 DISTINCT, realistic spoken General US English audio probes:
1. "id": "${slug}", "level": "${input.level}", plus concise "titlePt", "titleEn", "descriptionPt", "descriptionEn".
2. "recognition" (Auditory Word Recognition):
   - "audioText": 1 natural spoken General US sentence (10-16 words).
   - "translationPt": Natural pt-BR translation.
   - "targetWords": Exactly 4 distinct words or short 2-word expressions that appear VERBATIM inside "audioText" (case-insensitive substring match).
   - "distractorWords": Exactly 5 plausible English words/expressions that DO NOT appear anywhere inside "audioText".
   - "tipPt": 1-2 short pt-BR tips about reductions/stress in this sentence.
3. "segmentation" (Connected Speech Chunking):
   - "audioText": 1 natural spoken General US sentence (9-15 words) featuring linking or reductions (e.g., gonna, wanna, flap /ɾ/, phrasal verb linking).
   - "translationPt": Natural pt-BR translation.
   - "orderedChunks": Split the ENTIRE "audioText" sequentially into 3 or 4 meaningful spoken chunks.
   - "distractorChunk": 1 plausible extra chunk that does NOT appear in "audioText".
   - "connectedSpeechTipPt": 1-2 short pt-BR sentences explaining the connected speech transitions.
4. "comprehension" (Real-Time Meaning):
   - "audioText": 2 natural spoken sentences (22-36 words total) forming a realistic short voice message or update.
   - "translationPt": Natural pt-BR translation.
   - "questions": Exactly 2 multiple-choice questions (3-4 English options each, valid 0-based correctIndex, explanationPt in pt-BR).
5. "speed" (Natural 1.0x vs 0.75x Speed Sensitivity):
   - "audioText": 1 fast, idiomatic General US sentence (12-19 words) with natural reductions/linking.
   - "translationPt": Natural pt-BR translation.
   - "promptEn", "promptPt", "options" (4 English options), valid "correctIndex", and "reductionTipPt" in pt-BR explaining why fast speech makes this tricky.`

  const parsed = await generateStructuredJson({
    contents: prompt,
    temperature: 0.45,
    responseJsonSchema: responseSchema,
    schema: ListeningDiagnosticSetSchema
  })

  return normalizeAndValidateDiagnosticSet({
    ...parsed,
    id: slug,
    level: input.level
  })
}
