import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import {
  clearOfflineAudioManifestCache,
  hasOfflineSeedAudioClip,
  resolveOfflineSeedAudioClip
} from '../src/main/services/offline-audio-store.ts'
import {
  buildSeedAudioKey,
  collectCurriculumSeedSentences,
  extractSampleRateFromMimeType,
  isSeedAudioOversized,
  pcm16ToWav
} from '../src/main/services/wav-utils.ts'
import { CurriculumSeedSchema } from '../src/shared/tracks-contracts.ts'

describe('Offline Neural Seed Audio Pipeline', () => {
  it('wraps PCM16 audio into a valid 44-byte RIFF/WAVE header', () => {
    const pcm = new Uint8Array([0x01, 0x02, 0x03, 0x04])
    const wav = pcm16ToWav(pcm, 24000, 1)

    assert.equal(wav.byteLength, 48)
    assert.equal(Buffer.from(wav.slice(0, 4)).toString('ascii'), 'RIFF')
    assert.equal(Buffer.from(wav.slice(8, 12)).toString('ascii'), 'WAVE')
    assert.equal(Buffer.from(wav.slice(36, 40)).toString('ascii'), 'data')
    assert.equal(Buffer.from(wav).readUInt32LE(24), 24000)
    assert.equal(Buffer.from(wav).readUInt32LE(40), 4)
    assert.equal(extractSampleRateFromMimeType('audio/L16;codec=pcm;rate=24000'), 24000)
    assert.equal(extractSampleRateFromMimeType(undefined, 22050), 22050)
  })

  it('produces deterministic normalized keys per text and accent', () => {
    const a = buildSeedAudioKey('  Hello   world! ', 'US')
    const b = buildSeedAudioKey('Hello world!', 'US')
    const c = buildSeedAudioKey('Hello world!', 'UK')

    assert.equal(a, b)
    assert.notEqual(a, c)
    assert.ok(a.startsWith('US-'))
    assert.ok(c.startsWith('UK-'))
  })

  it('extracts deduplicated spoken prompts across curriculum-seed.json', () => {
    const raw = JSON.parse(
      readFileSync(
        join(process.cwd(), 'src/main/database/data/curriculum-seed.json'),
        'utf-8'
      )
    ) as unknown
    const curriculum = CurriculumSeedSchema.parse(raw)
    const sentences = collectCurriculumSeedSentences(curriculum, [
      'I thought they worked through both checklists before lunch.',
      '  Unique   practice drill sentence. '
    ])

    assert.ok(sentences.includes('Unique practice drill sentence.'))
    assert.ok(sentences.length >= 20)
    assert.equal(new Set(sentences).size, sentences.length)
  })

  it('resolves valid cached clips and rejects path-traversal manifest entries', () => {
    const tempDir = mkdtempSync(join(tmpdir(), 'english-checks-audio-test-'))
    clearOfflineAudioManifestCache()

    try {
      const sampleWav = pcm16ToWav(new Uint8Array([10, 20, 30, 40]), 24000, 1)
      const validKey = buildSeedAudioKey('Good morning team', 'US')
      const clipName = `${validKey}.wav`
      writeFileSync(join(tempDir, clipName), sampleWav)

      writeFileSync(
        join(tempDir, 'manifest.json'),
        JSON.stringify({
          version: 1,
          generatedAt: '2026-12-01T12:00:00.000Z',
          entries: {
            [validKey]: {
              key: validKey,
              accent: 'US',
              text: 'Good morning team',
              fileName: clipName,
              mimeType: 'audio/wav',
              voiceLabel: 'Gemini Neural US (Kore)',
              bytes: sampleWav.byteLength
            }
          }
        })
      )

      const resolved = resolveOfflineSeedAudioClip(tempDir, 'Good   morning team ', 'US')
      assert.ok(resolved)
      assert.equal(resolved.key, validKey)
      assert.equal(resolved.mimeType, 'audio/wav')
      assert.equal(resolved.bytes.byteLength, sampleWav.byteLength)
      assert.equal(hasOfflineSeedAudioClip(tempDir, 'Good morning team', 'US'), true)
      assert.equal(hasOfflineSeedAudioClip(tempDir, 'Good morning team', 'UK'), false)
      assert.equal(resolveOfflineSeedAudioClip(tempDir, 'Good morning team', 'UK'), null)

      clearOfflineAudioManifestCache()
      const traversalKey = buildSeedAudioKey('Malicious path', 'US')
      writeFileSync(
        join(tempDir, 'manifest.json'),
        JSON.stringify({
          version: 1,
          generatedAt: '2026-12-01T12:00:00.000Z',
          entries: {
            [traversalKey]: {
              key: traversalKey,
              accent: 'US',
              text: 'Malicious path',
              fileName: '../secret.wav',
              mimeType: 'audio/wav',
              voiceLabel: 'Evil',
              bytes: 4
            }
          }
        })
      )
      assert.equal(resolveOfflineSeedAudioClip(tempDir, 'Malicious path', 'US'), null)
    } finally {
      clearOfflineAudioManifestCache()
      rmSync(tempDir, { recursive: true, force: true })
    }
  })

  it('flags oversized instruction-leaked WAV clips while keeping clean clips intact', () => {
    assert.equal(
      isSeedAudioOversized('I thought they worked through the whole problem together.', 202_170),
      false
    )
    assert.equal(
      isSeedAudioOversized('I thought they worked through the whole problem together.', 899_068),
      true
    )
    assert.equal(
      isSeedAudioOversized(
        'I took ownership of profiling the API and documenting the fix.',
        345_148
      ),
      false
    )
    assert.equal(
      isSeedAudioOversized(
        "Caching permission lookups definitely cuts database load, but what happens if a user's access is revoked and the cache serves stale roles for five minutes?",
        588_028
      ),
      false
    )
    assert.equal(
      isSeedAudioOversized(
        'A single un-replicated auth service becomes a single point of failure.',
        563_068
      ),
      true
    )
  })
})
