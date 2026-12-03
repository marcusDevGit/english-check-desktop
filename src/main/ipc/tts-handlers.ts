import {
  GetOfflineAudioRequestSchema,
  IPC_CHANNELS
} from '../../shared/ipc-contracts'
import { getOfflineSeedAudioClip } from '../services/offline-audio'
import { registerValidatedHandler } from './safe-handle'

export function registerTtsHandlers(): void {
  registerValidatedHandler(
    IPC_CHANNELS.TTS_GET_OFFLINE_AUDIO,
    GetOfflineAudioRequestSchema,
    (input) => getOfflineSeedAudioClip(input.text, input.accent)
  )
}
