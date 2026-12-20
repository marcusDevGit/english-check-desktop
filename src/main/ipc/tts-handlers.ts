import {
  GetOfflineAudioRequestSchema,
  HasSeedAudioRequestSchema,
  IPC_CHANNELS
} from '../../shared/ipc-contracts'
import {
  getOrSynthesizeNeuralSpeech,
  purgeDynamicTtsCache,
  readDynamicTtsCacheStats
} from '../services/neural-tts'
import { hasOfflineUkSeedAudio } from '../services/offline-audio'
import { registerValidatedHandler } from './safe-handle'

export function registerTtsHandlers(): void {
  registerValidatedHandler(
    IPC_CHANNELS.TTS_GET_OFFLINE_AUDIO,
    GetOfflineAudioRequestSchema,
    (input) => getOrSynthesizeNeuralSpeech(input.text, input.accent, input.voiceVariant)
  )

  registerValidatedHandler(
    IPC_CHANNELS.TTS_HAS_SEED_UK,
    HasSeedAudioRequestSchema,
    (input) => hasOfflineUkSeedAudio(input.text)
  )

  registerValidatedHandler(IPC_CHANNELS.TTS_GET_CACHE_STATS, null, () =>
    readDynamicTtsCacheStats()
  )

  registerValidatedHandler(IPC_CHANNELS.TTS_CLEAR_CACHE, null, () =>
    purgeDynamicTtsCache()
  )
}
