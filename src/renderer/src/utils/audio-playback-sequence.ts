export type SupportedPlaybackRate = 1.0 | 0.8

export const PLAYBACK_RATES: readonly SupportedPlaybackRate[] = [1.0, 0.8]

export const SHADOWING_LOOP_GAP_MS = 700

export type ComparePhase = 'idle' | 'native' | 'user'

export type CompareTransitionEvent = 'start' | 'native_ended' | 'user_ended' | 'stop'

export function normalizePlaybackRate(rate: number): SupportedPlaybackRate {
  return rate === 0.8 ? 0.8 : 1.0
}

export function transitionComparePhase(
  current: ComparePhase,
  event: CompareTransitionEvent
): ComparePhase {
  switch (event) {
    case 'start':
      return 'native'
    case 'native_ended':
      return current === 'native' ? 'user' : current
    case 'user_ended':
      return current === 'user' ? 'idle' : current
    case 'stop':
      return 'idle'
  }
}
