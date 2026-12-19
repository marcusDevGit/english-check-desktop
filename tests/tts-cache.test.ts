import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, it } from 'node:test'
import { createSpeechResolver } from '../src/main/services/neural-tts-logic.ts'
import {
  clearDynamicTtsCache,
  getDynamicTtsCacheStats,
  readCachedDynamicAudioClip,
  writeCachedDynamicAudioClip
} from '../src/main/services/tts-cache-store.ts'
import { buildSeedAudioKey, pcm16ToWav } from '../src/main/services/wav-utils.ts'

describe('On-Demand Neural TTS Cache & Resolver', () => {
  it('writes, reads, counts stats, evicts oldest LRU entries, and clears cache', () => {
    const cacheDir = mkdtempSync(join(tmpdir(), 'tts-cache-test-'))
    try {
      const sampleWav = pcm16ToWav(new Uint8Array([1, 2, 3, 4, 5, 6]))

      assert.equal(readCachedDynamicAudioClip(cacheDir, 'First dynamic drill', 'US'), null)

      const first = writeCachedDynamicAudioClip(
        cacheDir,
        'First dynamic drill',
        'US',
        sampleWav,
        2
      )
      assert.ok(first)
      assert.equal(first.voiceLabel, 'Gemini Neural US (Kore)')

      const firstPath = join(
        cacheDir,
        `${buildSeedAudioKey('First dynamic drill', 'US')}.wav`
      )
      const olderTime = new Date(Date.now() - 20_000)
      utimesSync(firstPath, olderTime, olderTime)

      writeCachedDynamicAudioClip(cacheDir, 'Second dynamic drill', 'UK', sampleWav, 2)
      const secondPath = join(
        cacheDir,
        `${buildSeedAudioKey('Second dynamic drill', 'UK')}.wav`
      )
      const middleTime = new Date(Date.now() - 10_000)
      utimesSync(secondPath, middleTime, middleTime)

      // Touch first clip via read so second clip becomes LRU victim
      const hit = readCachedDynamicAudioClip(cacheDir, 'First dynamic drill', 'US')
      assert.ok(hit)
      assert.equal(hit.bytes.byteLength, sampleWav.byteLength)

      writeCachedDynamicAudioClip(cacheDir, 'Third dynamic drill', 'US', sampleWav, 2)

      assert.ok(readCachedDynamicAudioClip(cacheDir, 'First dynamic drill', 'US'))
      assert.equal(readCachedDynamicAudioClip(cacheDir, 'Second dynamic drill', 'UK'), null)
      assert.ok(readCachedDynamicAudioClip(cacheDir, 'Third dynamic drill', 'US'))

      const stats = getDynamicTtsCacheStats(cacheDir)
      assert.equal(stats.clipCount, 2)
      assert.equal(stats.totalBytes, sampleWav.byteLength * 2)

      const cleared = clearDynamicTtsCache(cacheDir)
      assert.equal(cleared.removedCount, 2)
      assert.equal(getDynamicTtsCacheStats(cacheDir).clipCount, 0)
    } finally {
      rmSync(cacheDir, { recursive: true, force: true })
    }
  })

  it('resolves seed first, caches synthesized clips, deduplicates concurrent calls, and falls back gracefully', async () => {
    const cacheDir = mkdtempSync(join(tmpdir(), 'tts-resolver-test-'))
    try {
      const sampleWav = pcm16ToWav(new Uint8Array([10, 20, 30, 40]))
      let synthCalls = 0
      let apiKey: string | null = 'fake-gemini-key'
      let shouldThrow = false

      const resolve = createSpeechResolver({
        getSeedClip: (text, accent) =>
          text === 'Static seed phrase.'
            ? {
                key: buildSeedAudioKey(text, accent),
                bytes: sampleWav,
                mimeType: 'audio/wav',
                voiceLabel: 'Gemini Neural US (Kore)'
              }
            : null,
        getCacheDir: () => cacheDir,
        getApiKey: async () => apiKey,
        synthesize: async ({ accent }) => {
          synthCalls += 1
          await new Promise((r) => setTimeout(r, 25))
          if (shouldThrow) {
            throw new Error('429 RESOURCE_EXHAUSTED')
          }
          return {
            wavBytes: sampleWav,
            voiceLabel:
              accent === 'UK' ? 'Gemini Neural UK (Aoede)' : 'Gemini Neural US (Kore)'
          }
        }
      })

      // 1. Seed hit skips synthesis
      const seedRes = await resolve('  Static   seed phrase.  ', 'US')
      assert.ok(seedRes)
      assert.equal(synthCalls, 0)

      // 2. Concurrent dynamic requests deduplicate into a single synthesis call
      const [c1, c2] = await Promise.all([
        resolve('Dynamic AI sentence one.', 'UK'),
        resolve('Dynamic AI sentence one.', 'UK')
      ])
      assert.ok(c1 && c2)
      assert.equal(c1.voiceLabel, 'Gemini Neural UK (Aoede)')
      assert.equal(synthCalls, 1)

      // 3. Subsequent call hits local disk cache without re-synthesizing
      const cachedRes = await resolve('Dynamic AI sentence one.', 'UK')
      assert.ok(cachedRes)
      assert.equal(synthCalls, 1)

      // 4. Missing API key returns null silently for SAPI fallback
      apiKey = null
      const noKeyRes = await resolve('Another unseen phrase.', 'US')
      assert.equal(noKeyRes, null)
      assert.equal(synthCalls, 1)

      // 5. Synthesis error (e.g. 429 quota) returns null silently without throwing
      apiKey = 'fake-gemini-key'
      shouldThrow = true
      const quotaRes = await resolve('Quota limited phrase.', 'US')
      assert.equal(quotaRes, null)
      assert.equal(synthCalls, 2)

      // 6. Alternate US voiceVariant ('alt' / Puck) caches separately from default ('Kore')
      shouldThrow = false
      const altClip = await resolve('Static seed phrase.', 'US', 'alt')
      assert.ok(altClip)
      assert.equal(altClip.voiceLabel, 'Gemini Neural US (Puck)')
      assert.ok(altClip.key.startsWith('US-alt-'))
      assert.equal(synthCalls, 3)

      const altCached = await resolve('Static seed phrase.', 'US', 'alt')
      assert.ok(altCached)
      assert.equal(synthCalls, 3)
    } finally {
      rmSync(cacheDir, { recursive: true, force: true })
    }
  })
})
