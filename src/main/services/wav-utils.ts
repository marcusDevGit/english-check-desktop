import { createHash } from 'node:crypto'
import {
  normalizeSeedAudioText,
  type VoiceVariant
} from '../../shared/seed-audio.ts'
import type { CurriculumSeed } from '../../shared/tracks-contracts.ts'

export function buildSeedAudioKey(
  text: string,
  accent: 'US' | 'UK',
  voiceVariant: VoiceVariant = 'default'
): string {
  const normalized = normalizeSeedAudioText(text)
  const hashInput =
    voiceVariant === 'alt' ? `${accent}:alt:${normalized}` : `${accent}:${normalized}`
  const digest = createHash('sha256')
    .update(hashInput, 'utf-8')
    .digest('hex')
    .slice(0, 16)
  return voiceVariant === 'alt' ? `${accent}-alt-${digest}` : `${accent}-${digest}`
}

export function extractSampleRateFromMimeType(
  mimeType: string | undefined,
  fallbackRate: number = 24000
): number {
  if (!mimeType) return fallbackRate
  const match = /rate=(\d+)/i.exec(mimeType)
  if (!match) return fallbackRate
  const parsed = Number.parseInt(match[1] ?? '', 10)
  return Number.isFinite(parsed) && parsed >= 8000 && parsed <= 96000 ? parsed : fallbackRate
}

export function isSeedAudioOversized(text: string, byteLength: number): boolean {
  const normalizedLength = normalizeSeedAudioText(text).length
  const maxExpectedBytes = Math.max(420_000, normalizedLength * 3_800)
  return byteLength > maxExpectedBytes
}

export function pcm16ToWav(
  pcmBytes: Uint8Array,
  sampleRate: number = 24000,
  channels: number = 1
): Uint8Array {
  const bitsPerSample = 16
  const byteRate = sampleRate * channels * (bitsPerSample / 8)
  const blockAlign = channels * (bitsPerSample / 8)
  const header = Buffer.alloc(44)

  header.write('RIFF', 0, 'ascii')
  header.writeUInt32LE(36 + pcmBytes.byteLength, 4)
  header.write('WAVE', 8, 'ascii')
  header.write('fmt ', 12, 'ascii')
  header.writeUInt32LE(16, 16) // PCM subchunk size
  header.writeUInt16LE(1, 20) // AudioFormat = PCM (1)
  header.writeUInt16LE(channels, 22)
  header.writeUInt32LE(sampleRate, 24)
  header.writeUInt32LE(byteRate, 28)
  header.writeUInt16LE(blockAlign, 32)
  header.writeUInt16LE(bitsPerSample, 34)
  header.write('data', 36, 'ascii')
  header.writeUInt32LE(pcmBytes.byteLength, 40)

  const wav = new Uint8Array(44 + pcmBytes.byteLength)
  wav.set(header, 0)
  wav.set(pcmBytes, 44)
  return wav
}

export function collectCurriculumSeedSentences(
  curriculum: CurriculumSeed,
  practiceSentences: string[] = []
): string[] {
  const seen = new Set<string>()
  const unique: string[] = []

  const add = (candidate: string | null | undefined): void => {
    if (!candidate) return
    const normalized = normalizeSeedAudioText(candidate)
    if (!normalized || seen.has(normalized)) return
    seen.add(normalized)
    unique.push(normalized)
  }

  for (const sentence of practiceSentences) {
    add(sentence)
  }

  for (const track of curriculum) {
    for (const lesson of track.lessons) {
      for (const item of lesson.cheatSheet) {
        add(item.example)
      }
      for (const activity of lesson.activities) {
        const { payload } = activity
        if (payload.type === 'shadowing' || payload.type === 'listening_repeat') {
          add(payload.sentence)
        } else if (payload.type === 'open_qa') {
          add(payload.question)
        } else if (payload.type === 'roleplay') {
          add(payload.openingLine)
        }
      }
    }
  }

  return unique
}
