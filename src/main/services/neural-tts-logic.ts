import type { Accent, OfflineAudioClip } from '../../shared/ipc-contracts.ts'
import {
  normalizeSeedAudioText,
  type VoiceVariant
} from '../../shared/seed-audio.ts'
import {
  readCachedDynamicAudioClip,
  writeCachedDynamicAudioClip
} from './tts-cache-store.ts'
import { buildSeedAudioKey } from './wav-utils.ts'

export interface SpeechResolverDeps {
  getSeedClip: (text: string, accent: Accent) => OfflineAudioClip | null
  getCacheDir: () => string
  getApiKey: () => Promise<string | null>
  synthesize: (params: {
    apiKey: string
    text: string
    accent: Accent
    voiceVariant: VoiceVariant
  }) => Promise<{ wavBytes: Uint8Array; voiceLabel: string }>
  maxCachedClips?: number
}

/**
 * Resolves speech clips in 4 tiers: static seed -> local disk cache -> Gemini TTS -> null (SAPI fallback).
 */
export function createSpeechResolver(deps: SpeechResolverDeps) {
  const inFlight = new Map<string, Promise<OfflineAudioClip | null>>()

  return async function resolveSpeechClip(
    rawText: string,
    accent: Accent,
    voiceVariant: VoiceVariant = 'default'
  ): Promise<OfflineAudioClip | null> {
    const text = normalizeSeedAudioText(rawText)
    if (!text) return null

    if (voiceVariant === 'default') {
      const seedClip = deps.getSeedClip(text, accent)
      if (seedClip) {
        return seedClip
      }
    }

    const cacheDir = deps.getCacheDir()
    const cachedClip = readCachedDynamicAudioClip(cacheDir, text, accent, voiceVariant)
    if (cachedClip) {
      return cachedClip
    }

    const requestKey = buildSeedAudioKey(text, accent, voiceVariant)
    const activePromise = inFlight.get(requestKey)
    if (activePromise) {
      return activePromise
    }

    const task = (async (): Promise<OfflineAudioClip | null> => {
      try {
        const apiKey = await deps.getApiKey()
        if (!apiKey) {
          return null
        }

        const { wavBytes } = await deps.synthesize({
          apiKey,
          text,
          accent,
          voiceVariant
        })
        return (
          writeCachedDynamicAudioClip(
            cacheDir,
            text,
            accent,
            wavBytes,
            deps.maxCachedClips,
            voiceVariant
          ) ?? null
        )
      } catch {
        // Silent fallback so UI falls through to Windows SAPI seamlessly
        return null
      } finally {
        inFlight.delete(requestKey)
      }
    })()

    inFlight.set(requestKey, task)
    return task
  }
}
