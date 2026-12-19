import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  normalizePlaybackRate,
  PLAYBACK_RATES,
  SHADOWING_LOOP_GAP_MS,
  transitionComparePhase
} from '../src/renderer/src/utils/audio-playback-sequence.ts'

describe('Audio Playback Sequence Helpers', () => {
  it('supports 1.0x, 0.85x, and 0.75x playback speeds and normalizes legacy/unexpected rates', () => {
    assert.deepEqual(PLAYBACK_RATES, [1.0, 0.85, 0.75])
    assert.equal(normalizePlaybackRate(0.75), 0.75)
    assert.equal(normalizePlaybackRate(0.85), 0.85)
    assert.equal(normalizePlaybackRate(0.8), 0.85)
    assert.equal(normalizePlaybackRate(1.0), 1.0)
    assert.equal(normalizePlaybackRate(0.95), 1.0)
    assert.ok(SHADOWING_LOOP_GAP_MS >= 500)
  })

  it('transitions sequential compare phases cleanly and ignores out-of-order events', () => {
    let phase = transitionComparePhase('idle', 'start')
    assert.equal(phase, 'native')

    // user_ended should not interrupt while native phase is active
    assert.equal(transitionComparePhase(phase, 'user_ended'), 'native')

    phase = transitionComparePhase(phase, 'native_ended')
    assert.equal(phase, 'user')

    phase = transitionComparePhase(phase, 'user_ended')
    assert.equal(phase, 'idle')

    assert.equal(transitionComparePhase('native', 'stop'), 'idle')
    assert.equal(transitionComparePhase('idle', 'native_ended'), 'idle')
  })
})
