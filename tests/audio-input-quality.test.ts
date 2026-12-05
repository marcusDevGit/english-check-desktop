import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  assessCapturedAudio,
  computeScaledTimeDomainPeak
} from '../src/renderer/src/utils/audio-input-quality.ts'

describe('Audio Input Quality Assessment', () => {
  it('computes scaled peak amplitude from PCM uint8 time-domain samples', () => {
    const flatCenter = new Uint8Array(32).fill(128)
    assert.equal(computeScaledTimeDomainPeak(flatCenter), 0)

    const quietWave = new Uint8Array([128, 134, 122, 128])
    const expected = (6 / 128) * 1.8
    assert.ok(Math.abs(computeScaledTimeDomainPeak(quietWave) - expected) < 0.001)

    const loudWave = new Uint8Array([0, 255])
    assert.equal(computeScaledTimeDomainPeak(loudWave), 1)
  })

  it('flags recordings shorter than minimum duration as too_short', () => {
    const result = assessCapturedAudio([0.4, 0.5, 0.3], 300)
    assert.equal(result.status, 'too_short')
  })

  it('flags flat or empty streams as silent and weak streams as too_quiet', () => {
    const empty = assessCapturedAudio([], 1200)
    assert.equal(empty.status, 'silent')

    const muted = assessCapturedAudio(Array.from({ length: 40 }, () => 0.01), 1500)
    assert.equal(muted.status, 'silent')

    const almostSilentWithSingleClick = assessCapturedAudio(
      [...Array.from({ length: 49 }, () => 0.01), 0.09],
      1800
    )
    assert.equal(almostSilentWithSingleClick.status, 'too_quiet')
  })

  it('marks normal speech peaks as ok', () => {
    const speechPeaks = [
      0.02, 0.08, 0.25, 0.42, 0.31, 0.18, 0.04, 0.22, 0.39, 0.28, 0.12, 0.03
    ]
    const result = assessCapturedAudio(speechPeaks, 2100)
    assert.equal(result.status, 'ok')
    assert.ok(result.maxPeak >= 0.4)
    assert.ok(result.activeRatio > 0.5)
  })
})
