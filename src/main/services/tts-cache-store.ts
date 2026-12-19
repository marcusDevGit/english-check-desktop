import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync
} from 'node:fs'
import { resolve, sep } from 'node:path'
import type { Accent, OfflineAudioClip } from '../../shared/ipc-contracts.ts'
import { getNeuralTtsProfile, type VoiceVariant } from '../../shared/seed-audio.ts'
import { buildSeedAudioKey } from './wav-utils.ts'

export const DEFAULT_MAX_DYNAMIC_TTS_CLIPS = 300
const MIN_WAV_BYTES = 45

function resolveSafeWavPath(cacheDir: string, key: string): string | null {
  if (!/^[a-zA-Z0-9._-]+$/.test(key)) return null
  const normalizedDir = resolve(cacheDir)
  const targetPath = resolve(normalizedDir, `${key}.wav`)
  if (!targetPath.startsWith(`${normalizedDir}${sep}`)) {
    return null
  }
  return targetPath
}

function listCachedWavEntries(
  normalizedDir: string
): Array<{ path: string; size: number; mtimeMs: number }> {
  if (!existsSync(normalizedDir)) return []

  const entries: Array<{ path: string; size: number; mtimeMs: number }> = []
  for (const name of readdirSync(normalizedDir)) {
    if (!name.endsWith('.wav')) continue
    const fullPath = resolve(normalizedDir, name)
    if (!fullPath.startsWith(`${normalizedDir}${sep}`)) continue
    try {
      const stats = statSync(fullPath)
      if (stats.isFile()) {
        entries.push({ path: fullPath, size: stats.size, mtimeMs: stats.mtimeMs })
      }
    } catch {
      // Ignore transient unlink errors
    }
  }
  return entries
}

/**
 * Reads a previously synthesized dynamic TTS WAV clip from userData cache and updates LRU mtime.
 */
export function readCachedDynamicAudioClip(
  cacheDir: string,
  text: string,
  accent: Accent,
  voiceVariant: VoiceVariant = 'default'
): OfflineAudioClip | null {
  const key = buildSeedAudioKey(text, accent, voiceVariant)
  const targetPath = resolveSafeWavPath(cacheDir, key)
  if (!targetPath || !existsSync(targetPath)) {
    return null
  }

  try {
    const fileBuffer = readFileSync(targetPath)
    if (fileBuffer.byteLength < MIN_WAV_BYTES) {
      return null
    }

    try {
      const now = new Date()
      utimesSync(targetPath, now, now)
    } catch {
      // Best-effort LRU timestamp refresh
    }

    return {
      key,
      bytes: new Uint8Array(
        fileBuffer.buffer,
        fileBuffer.byteOffset,
        fileBuffer.byteLength
      ),
      mimeType: 'audio/wav',
      voiceLabel: getNeuralTtsProfile(accent, voiceVariant).label
    }
  } catch {
    return null
  }
}

/**
 * Writes a synthesized WAV clip atomically into cacheDir and enforces the LRU entry cap.
 */
export function writeCachedDynamicAudioClip(
  cacheDir: string,
  text: string,
  accent: Accent,
  wavBytes: Uint8Array,
  maxClips: number = DEFAULT_MAX_DYNAMIC_TTS_CLIPS,
  voiceVariant: VoiceVariant = 'default'
): OfflineAudioClip | null {
  if (wavBytes.byteLength < MIN_WAV_BYTES) {
    return null
  }

  const normalizedDir = resolve(cacheDir)
  mkdirSync(normalizedDir, { recursive: true })

  const key = buildSeedAudioKey(text, accent, voiceVariant)
  const targetPath = resolveSafeWavPath(normalizedDir, key)
  if (!targetPath) return null

  const tempPath = `${targetPath}.${process.pid}.tmp`
  writeFileSync(tempPath, wavBytes)
  renameSync(tempPath, targetPath)

  const cachedFiles = listCachedWavEntries(normalizedDir)
  if (cachedFiles.length > maxClips) {
    cachedFiles.sort((a, b) => a.mtimeMs - b.mtimeMs)
    const excessCount = cachedFiles.length - maxClips
    for (let i = 0; i < excessCount; i++) {
      const victim = cachedFiles[i]
      if (victim && victim.path !== targetPath) {
        rmSync(victim.path, { force: true })
      }
    }
  }

  return {
    key,
    bytes: wavBytes,
    mimeType: 'audio/wav',
    voiceLabel: getNeuralTtsProfile(accent, voiceVariant).label
  }
}

export function getDynamicTtsCacheStats(cacheDir: string): {
  clipCount: number
  totalBytes: number
} {
  const entries = listCachedWavEntries(resolve(cacheDir))
  let totalBytes = 0
  for (const entry of entries) {
    totalBytes += entry.size
  }
  return {
    clipCount: entries.length,
    totalBytes
  }
}

export function clearDynamicTtsCache(cacheDir: string): { removedCount: number } {
  const entries = listCachedWavEntries(resolve(cacheDir))
  let removedCount = 0
  for (const entry of entries) {
    rmSync(entry.path, { force: true })
    removedCount += 1
  }
  return { removedCount }
}
