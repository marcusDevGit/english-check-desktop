import {
  GetOfflineAudioRequestSchema,
  IPC_CHANNELS
} from '../../shared/ipc-contracts'
import {
  getOrSynthesizeNeuralSpeech,
  purgeDynamicTtsCache,
  readDynamicTtsCacheStats
} from '../services/neural-tts'
import { registerValidatedHandler } from './safe-handle'

export function registerTtsHandlers(): void {
  registerValidatedHandler(
    IPC_CHANNELS.TTS_GET_OFFLINE_AUDIO,
    GetOfflineAudioRequestSchema,
    (input) => getOrSynthesizeNeuralSpeech(input.text, input.accent)
  )

  registerValidatedHandler(IPC_CHANNELS.TTS_GET_CACHE_STATS, null, () =>
    readDynamicTtsCacheStats()
  )

  registerValidatedHandler(IPC_CHANNELS.TTS_CLEAR_CACHE, null, () =>
    purgeDynamicTtsCache()
  )
}
