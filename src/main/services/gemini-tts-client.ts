import type { GoogleGenAI } from '@google/genai'
import {
  DEFAULT_GEMINI_TTS_MODEL,
  getNeuralTtsProfile,
  type VoiceVariant
} from '../../shared/seed-audio.ts'
import {
  extractSampleRateFromMimeType,
  isSeedAudioOversized,
  pcm16ToWav
} from './wav-utils.ts'

export interface SynthesizeGeminiTtsOptions {
  ai: GoogleGenAI
  text: string
  accent: 'US' | 'UK'
  voiceVariant?: VoiceVariant
  model?: string
  maxAttempts?: number
  retryOn429?: boolean
  rejectOversizedOnFirstAttempt?: boolean
  onRetry?: (attempt: number, maxAttempts: number, waitMs: number) => void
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

function isRetryableTtsError(error: unknown, retryOn429: boolean): boolean {
  const status = getErrorStatus(error)
  const raw = (error instanceof Error ? error.message : String(error)).toLowerCase()
  if (status === 429) {
    return retryOn429 && !raw.includes('perday')
  }
  if (status !== null && status >= 500 && status <= 504) {
    return true
  }
  return /econnreset|etimedout|fetch failed|network|returned no audio|oversized/i.test(
    raw
  )
}

/**
 * Synthesizes an English phrase with Gemini TTS and wraps PCM16 responses as 24kHz WAV.
 */
export async function synthesizeGeminiTtsClip(
  options: SynthesizeGeminiTtsOptions
): Promise<{ wavBytes: Uint8Array; voiceLabel: string }> {
  const model = options.model ?? DEFAULT_GEMINI_TTS_MODEL
  const maxAttempts = options.maxAttempts ?? 2
  const retryOn429 = options.retryOn429 ?? false
  const rejectOversized = options.rejectOversizedOnFirstAttempt ?? true
  const profile = getNeuralTtsProfile(options.accent, options.voiceVariant ?? 'default')

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const contentPrompt =
        attempt === 1 ? `${profile.promptPrefix}${options.text}` : options.text
      const response = await options.ai.models.generateContent({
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

      let wavBytes: Uint8Array | null = null
      for (const candidate of response.candidates ?? []) {
        for (const part of candidate.content?.parts ?? []) {
          const inline = part.inlineData
          if (inline?.data) {
            const rawBytes = Uint8Array.from(Buffer.from(inline.data, 'base64'))
            const mime = (inline.mimeType ?? '').toLowerCase()
            wavBytes = mime.includes('wav')
              ? rawBytes
              : pcm16ToWav(
                  rawBytes,
                  extractSampleRateFromMimeType(inline.mimeType, 24000),
                  1
                )
            break
          }
        }
        if (wavBytes) break
      }

      if (!wavBytes) {
        throw new Error(`Gemini TTS (${model}) returned no audio inlineData.`)
      }

      if (
        rejectOversized &&
        attempt === 1 &&
        profile.promptPrefix.length > 0 &&
        isSeedAudioOversized(options.text, wavBytes.byteLength)
      ) {
        throw new Error('Gemini TTS returned oversized audio on prefixed prompt.')
      }

      return { wavBytes, voiceLabel: profile.label }
    } catch (error) {
      if (attempt >= maxAttempts || !isRetryableTtsError(error, retryOn429)) {
        throw error
      }
      const status = getErrorStatus(error)
      const waitMs = status === 429 ? extractRetryDelayMs(error) : 1500 * attempt
      options.onRetry?.(attempt, maxAttempts, waitMs)
      await sleep(waitMs)
    }
  }

  throw new Error(`Gemini TTS (${model}) exhausted retries.`)
}
