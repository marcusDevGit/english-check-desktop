import { existsSync, readFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import {
  SeedAudioManifestSchema,
  type OfflineAudioClip,
  type SeedAudioManifest
} from '../../shared/ipc-contracts.ts'
import { buildSeedAudioKey } from './wav-utils.ts'

const manifestCache = new Map<string, SeedAudioManifest | null>()

export function clearOfflineAudioManifestCache(): void {
  manifestCache.clear()
}

function loadManifest(dirPath: string): SeedAudioManifest | null {
  const normalizedDir = resolve(dirPath)
  if (manifestCache.has(normalizedDir)) {
    return manifestCache.get(normalizedDir) ?? null
  }

  const manifestPath = resolve(normalizedDir, 'manifest.json')
  if (!existsSync(manifestPath)) {
    manifestCache.set(normalizedDir, null)
    return null
  }

  try {
    const raw = JSON.parse(readFileSync(manifestPath, 'utf-8')) as unknown
    const parsed = SeedAudioManifestSchema.safeParse(raw)
    if (!parsed.success) {
      manifestCache.set(normalizedDir, null)
      return null
    }
    manifestCache.set(normalizedDir, parsed.data)
    return parsed.data
  } catch {
    manifestCache.set(normalizedDir, null)
    return null
  }
}

function resolveManifestEntry(
  dirPath: string,
  text: string,
  accent: 'US' | 'UK'
): { entry: SeedAudioManifest['entries'][string]; targetPath: string } | null {
  const normalizedDir = resolve(dirPath)
  const manifest = loadManifest(normalizedDir)
  if (!manifest) return null

  const key = buildSeedAudioKey(text, accent)
  const entry = manifest.entries[key]
  if (!entry) return null

  const targetPath = resolve(normalizedDir, entry.fileName)
  if (!targetPath.startsWith(`${normalizedDir}${sep}`)) {
    return null
  }

  if (!existsSync(targetPath)) {
    return null
  }

  return { entry, targetPath }
}

export function hasOfflineSeedAudioClip(
  dirPath: string,
  text: string,
  accent: 'US' | 'UK'
): boolean {
  return resolveManifestEntry(dirPath, text, accent) !== null
}

export function resolveOfflineSeedAudioClip(
  dirPath: string,
  text: string,
  accent: 'US' | 'UK'
): OfflineAudioClip | null {
  const resolved = resolveManifestEntry(dirPath, text, accent)
  if (!resolved) return null

  const { entry, targetPath } = resolved
  const fileBuffer = readFileSync(targetPath)
  if (fileBuffer.byteLength === 0) {
    return null
  }

  return {
    key: entry.key,
    bytes: new Uint8Array(
      fileBuffer.buffer,
      fileBuffer.byteOffset,
      fileBuffer.byteLength
    ),
    mimeType: entry.mimeType,
    voiceLabel: entry.voiceLabel
  }
}
