import { app } from 'electron'
import { join } from 'node:path'
import type { Accent, OfflineAudioClip } from '../../shared/ipc-contracts'
import {
  hasOfflineSeedAudioClip,
  resolveOfflineSeedAudioClip
} from './offline-audio-store'

export function getOfflineSeedAudioDirectory(): string {
  if (app.isPackaged) {
    return join(process.resourcesPath, 'seed-audio')
  }
  return join(app.getAppPath(), 'assets', 'seed-audio')
}

export function getOfflineSeedAudioClip(
  text: string,
  accent: Accent
): OfflineAudioClip | null {
  return resolveOfflineSeedAudioClip(getOfflineSeedAudioDirectory(), text, accent)
}

export function hasOfflineUkSeedAudio(text: string): boolean {
  return hasOfflineSeedAudioClip(getOfflineSeedAudioDirectory(), text, 'UK')
}
