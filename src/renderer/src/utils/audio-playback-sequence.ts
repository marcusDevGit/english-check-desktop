export type SupportedPlaybackRate = 1.0 | 0.85 | 0.75

export const PLAYBACK_RATES: readonly SupportedPlaybackRate[] = [1.0, 0.85, 0.75]

export const SHADOWING_LOOP_GAP_MS = 700

export type ComparePhase = 'idle' | 'native' | 'user'

export type CompareTransitionEvent = 'start' | 'native_ended' | 'user_ended' | 'stop'

export function normalizePlaybackRate(rate: number): SupportedPlaybackRate {
  if (rate === 0.75) return 0.75
  if (rate === 0.85 || rate === 0.8) return 0.85
  return 1.0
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
