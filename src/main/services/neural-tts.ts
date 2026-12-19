import { GoogleGenAI } from '@google/genai'
import { app } from 'electron'
import { join } from 'node:path'
import type {
  Accent,
  OfflineAudioClip,
  TtsCacheStats,
  VoiceVariant
} from '../../shared/ipc-contracts'
import { DEFAULT_GEMINI_TTS_MODEL } from '../../shared/seed-audio'
import { synthesizeGeminiTtsClip } from './gemini-tts-client'
import { createSpeechResolver } from './neural-tts-logic'
import { getOfflineSeedAudioClip } from './offline-audio'
import { getGeminiApiKey } from './settings-store'
import {
  clearDynamicTtsCache,
  getDynamicTtsCacheStats
} from './tts-cache-store'

const DYNAMIC_TTS_CACHE_DIR = 'tts-cache'

export function getDynamicTtsCacheDirectory(): string {
  return join(app.getPath('userData'), DYNAMIC_TTS_CACHE_DIR)
}

const resolveOnDemandSpeech = createSpeechResolver({
  getSeedClip: getOfflineSeedAudioClip,
  getCacheDir: getDynamicTtsCacheDirectory,
  getApiKey: getGeminiApiKey,
  synthesize: async ({ apiKey, text, accent, voiceVariant }) => {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { apiVersion: 'v1beta' }
    })
    return synthesizeGeminiTtsClip({
      ai,
      model: DEFAULT_GEMINI_TTS_MODEL,
      text,
      accent,
      voiceVariant,
      maxAttempts: 2,
      retryOn429: false,
      rejectOversizedOnFirstAttempt: true
    })
  }
})

export async function getOrSynthesizeNeuralSpeech(
  text: string,
  accent: Accent,
  voiceVariant: VoiceVariant = 'default'
): Promise<OfflineAudioClip | null> {
  return resolveOnDemandSpeech(text, accent, voiceVariant)
}

export function readDynamicTtsCacheStats(): TtsCacheStats {
  return getDynamicTtsCacheStats(getDynamicTtsCacheDirectory())
}

export function purgeDynamicTtsCache(): TtsCacheStats {
  clearDynamicTtsCache(getDynamicTtsCacheDirectory())
  return getDynamicTtsCacheStats(getDynamicTtsCacheDirectory())
}
