import { existsSync } from 'node:fs'
import fs from 'node:fs/promises'
import path from 'node:path'
import { GoogleGenAI } from '@google/genai'
import { SEED_PRACTICE_ITEMS } from '../src/main/database/seed'
import {
  buildSeedAudioKey,
  collectCurriculumSeedSentences,
  extractSampleRateFromMimeType,
  isSeedAudioOversized,
  pcm16ToWav
} from '../src/main/services/wav-utils'
import {
  SeedAudioManifestSchema,
  type Accent,
  type SeedAudioManifest
} from '../src/shared/ipc-contracts'
import { CurriculumSeedSchema } from '../src/shared/tracks-contracts'

interface CliOptions {
  accents: Accent[]
  limit: number | null
  delayMs: number
  dryRun: boolean
  listModels: boolean
  force: boolean
  forceAccent: Accent | 'both' | null
  forceOversized: boolean
  model: string
}

const VOICE_PROFILES: Record<Accent, { voiceName: string; label: string; promptPrefix: string }> = {
  US: {
    voiceName: 'Kore',
    label: 'Gemini Neural US (Kore)',
    promptPrefix: ''
  },
  UK: {
    voiceName: 'Aoede',
    label: 'Gemini Neural UK (Aoede)',
    promptPrefix: '[British English accent] '
  }
}

function loadEnvSafely(): void {
  const envPath = path.join(process.cwd(), '.env')
  if (existsSync(envPath) && typeof process.loadEnvFile === 'function') {
    process.loadEnvFile(envPath)
  }
}

function parseCliArgs(argv: string[]): CliOptions {
  let accentArg = 'both'
  let limit: number | null = null
  let delayMs = 6500
  let dryRun = false
  let listModels = false
  let force = false
  let forceAccent: Accent | 'both' | null = null
  let forceOversized = false
  let model = process.env.GEMINI_TTS_MODEL?.trim() || 'gemini-2.5-flash-preview-tts'

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]
    if (arg === '--dry-run') {
      dryRun = true
    } else if (arg === '--list-models') {
      listModels = true
    } else if (arg === '--force') {
      force = true
    } else if (arg === '--force-oversized') {
      forceOversized = true
    } else if (arg === '--force-accent' && argv[i + 1]) {
      const val = argv[++i]!.toLowerCase()
      forceAccent = val === 'us' ? 'US' : val === 'uk' ? 'UK' : 'both'
    } else if (arg === '--accent' && argv[i + 1]) {
      accentArg = argv[++i]!.toLowerCase()
    } else if (arg === '--limit' && argv[i + 1]) {
      const parsed = Number.parseInt(argv[++i]!, 10)
      if (Number.isFinite(parsed) && parsed > 0) limit = parsed
    } else if (arg === '--delay-ms' && argv[i + 1]) {
      const parsed = Number.parseInt(argv[++i]!, 10)
      if (Number.isFinite(parsed) && parsed >= 0) delayMs = parsed
    } else if (arg === '--model' && argv[i + 1]) {
      model = argv[++i]!.trim()
    }
  }

  const accents: Accent[] =
    accentArg === 'us' ? ['US'] : accentArg === 'uk' ? ['UK'] : ['US', 'UK']

  return {
    accents,
    limit,
    delayMs,
    dryRun,
    listModels,
    force,
    forceAccent,
    forceOversized,
    model
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getErrorStatus(error: unknown): number | null {
  if (typeof error === 'object' && error !== null && 'status' in error) {
    const status = (error as { status?: unknown }).status
    if (typeof status === 'number') return status
  }
  return null
}

function extractRetryDelayMs(error: unknown): number {
  const raw = error instanceof Error ? error.message : String(error)
  const retryInMatch = /retry in (\d+(?:\.\d+)?)s/i.exec(raw)
  if (retryInMatch?.[1]) {
    return Math.ceil(Number.parseFloat(retryInMatch[1]) * 1000) + 2000
  }
  const jsonDelayMatch = /"retryDelay"\s*:\s*"(\d+)s"/i.exec(raw)
  if (jsonDelayMatch?.[1]) {
    return Number.parseInt(jsonDelayMatch[1], 10) * 1000 + 2000
  }
  return 50_000
}

function isRetryableTtsError(error: unknown): boolean {
  const status = getErrorStatus(error)
  const raw = (error instanceof Error ? error.message : String(error)).toLowerCase()
  if (status === 429) {
    return !raw.includes('perday')
  }
  if (status !== null && status >= 500 && status <= 504) {
    return true
  }
  return /econnreset|etimedout|fetch failed|network|resource_exhausted|returned no audio/i.test(raw)
}

async function loadOrCreateManifest(manifestPath: string): Promise<SeedAudioManifest> {
  if (!existsSync(manifestPath)) {
    return {
      version: 1,
      generatedAt: new Date().toISOString(),
      entries: {}
    }
  }

  const raw = JSON.parse(await fs.readFile(manifestPath, 'utf-8')) as unknown
  const parsed = SeedAudioManifestSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error('Existing assets/seed-audio/manifest.json failed schema validation.')
  }
  return parsed.data
}

async function synthesizeClip(
  ai: GoogleGenAI,
  model: string,
  text: string,
  accent: Accent
): Promise<{ wavBytes: Uint8Array; voiceLabel: string }> {
  const profile = VOICE_PROFILES[accent]
  const maxAttempts = 4

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const contentPrompt =
        attempt === 1 ? `${profile.promptPrefix}${text}` : text
      const response = await ai.models.generateContent({
        model,
        contents: contentPrompt,
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: profile.voiceName
              }
            }
          }
        }
      })

      for (const candidate of response.candidates ?? []) {
        for (const part of candidate.content?.parts ?? []) {
          const inline = part.inlineData
          if (inline?.data) {
            const rawBytes = Uint8Array.from(Buffer.from(inline.data, 'base64'))
            const mime = (inline.mimeType ?? '').toLowerCase()
            if (mime.includes('wav')) {
              return { wavBytes: rawBytes, voiceLabel: profile.label }
            }
            const sampleRate = extractSampleRateFromMimeType(inline.mimeType, 24000)
            return {
              wavBytes: pcm16ToWav(rawBytes, sampleRate, 1),
              voiceLabel: profile.label
            }
          }
        }
      }

      throw new Error(`Gemini TTS (${model}) returned no audio inlineData.`)
    } catch (error) {
      if (attempt >= maxAttempts || !isRetryableTtsError(error)) {
        throw error
      }
      const status = getErrorStatus(error)
      const waitMs = status === 429 ? extractRetryDelayMs(error) : 3000 * attempt
      console.warn(
        `  Rate/transient error (attempt ${attempt}/${maxAttempts}), retrying in ${Math.ceil(
          waitMs / 1000
        )}s...`
      )
      await sleep(waitMs)
    }
  }

  throw new Error(`Gemini TTS (${model}) exhausted retries.`)
}

async function listProfileAudioModels(ai: GoogleGenAI): Promise<void> {
  const pager = await ai.models.list({
    config: { queryBase: true, pageSize: 100 }
  })

  const ttsOrAudio: string[] = []
  const otherGemini: string[] = []

  for await (const entry of pager) {
    const id = (entry.name ?? '').replace(/^models\//, '').trim()
    if (!id) continue
    const actions = entry.supportedActions ?? []
    const label = `${id}${entry.displayName ? ` (${entry.displayName})` : ''} [${actions.join(', ')}]`
    if (/tts|audio|live|speech/i.test(id)) {
      ttsOrAudio.push(label)
    } else if (id.toLowerCase().includes('gemini') && actions.includes('generateContent')) {
      otherGemini.push(label)
    }
  }

  console.log('\n=== TTS / Audio models available on this API key (v1beta) ===')
  if (ttsOrAudio.length === 0) {
    console.log('(none found)')
  } else {
    for (const line of ttsOrAudio.sort()) {
      console.log(`- ${line}`)
    }
  }

  console.log('\n=== Other Gemini generateContent models ===')
  for (const line of otherGemini.sort()) {
    console.log(`- ${line}`)
  }
}

async function main(): Promise<void> {
  loadEnvSafely()
  const options = parseCliArgs(process.argv.slice(2))

  if (options.listModels) {
    const apiKey = process.env.GEMINI_API_KEY?.trim()
    if (!apiKey) {
      console.error(
        'Missing GEMINI_API_KEY in environment or .env. Set GEMINI_API_KEY before running --list-models.'
      )
      process.exitCode = 1
      return
    }
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: 'v1beta' }
    })
    await listProfileAudioModels(ai)
    return
  }

  const curriculumPath = path.join(
    process.cwd(),
    'src',
    'main',
    'database',
    'data',
    'curriculum-seed.json'
  )
  const rawCurriculum = JSON.parse(await fs.readFile(curriculumPath, 'utf-8')) as unknown
  const curriculum = CurriculumSeedSchema.parse(rawCurriculum)
  const sentences = collectCurriculumSeedSentences(
    curriculum,
    SEED_PRACTICE_ITEMS.map((item) => item.sentence)
  )

  const outDir = path.join(process.cwd(), 'assets', 'seed-audio')
  const manifestPath = path.join(outDir, 'manifest.json')
  await fs.mkdir(outDir, { recursive: true })
  const manifest = await loadOrCreateManifest(manifestPath)

  const pending: Array<{ key: string; accent: Accent; text: string }> = []
  for (const accent of options.accents) {
    for (const text of sentences) {
      const key = buildSeedAudioKey(text, accent)
      const existing = manifest.entries[key]
      const fileExists = existing && existsSync(path.join(outDir, existing.fileName))
      const forcedByAccent =
        options.force ||
        options.forceAccent === 'both' ||
        options.forceAccent === accent
      const oversized =
        options.forceOversized && existing
          ? isSeedAudioOversized(text, existing.bytes)
          : false

      if (!fileExists || forcedByAccent || oversized) {
        pending.push({ key, accent, text })
      }
    }
  }

  const targetTasks =
    options.limit !== null ? pending.slice(0, options.limit) : pending

  console.log(
    `Offline neural audio pipeline: ${sentences.length} unique phrases, ` +
      `${Object.keys(manifest.entries).length} cached, ${pending.length} pending` +
      (options.limit !== null ? ` (capped at ${options.limit})` : '') +
      '.'
  )

  if (options.dryRun || targetTasks.length === 0) {
    return
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim()
  if (!apiKey) {
    console.error(
      'Missing GEMINI_API_KEY in environment or .env. Set GEMINI_API_KEY before running npm run generate:seed-audio.'
    )
    process.exitCode = 1
    return
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { apiVersion: 'v1beta' }
  })
  let generatedCount = 0

  for (let i = 0; i < targetTasks.length; i++) {
    const task = targetTasks[i]!
    const fileName = `${task.key}.wav`
    const filePath = path.join(outDir, fileName)
    console.log(
      `[${i + 1}/${targetTasks.length}] (${task.accent}) "${task.text.slice(0, 60)}${
        task.text.length > 60 ? '...' : ''
      }"`
    )

    const { wavBytes, voiceLabel } = await synthesizeClip(
      ai,
      options.model,
      task.text,
      task.accent
    )
    await fs.writeFile(filePath, wavBytes)

    manifest.generatedAt = new Date().toISOString()
    manifest.entries[task.key] = {
      key: task.key,
      accent: task.accent,
      text: task.text,
      fileName,
      mimeType: 'audio/wav',
      voiceLabel,
      bytes: wavBytes.byteLength
    }
    await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf-8')
    generatedCount += 1

    if (i < targetTasks.length - 1 && options.delayMs > 0) {
      await sleep(options.delayMs)
    }
  }

  console.log(`\nDone! Generated ${generatedCount} offline WAV clip(s) in ${outDir}`)
}

main().catch((error) => {
  console.error('Seed audio generation failed:', error)
  process.exitCode = 1
})
