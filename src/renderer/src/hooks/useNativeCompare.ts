import { useCallback, useEffect, useRef, useState } from 'react'
import type { Accent } from '../../../shared/ipc-contracts'
import {
  transitionComparePhase,
  type ComparePhase,
  type SupportedPlaybackRate
} from '../utils/audio-playback-sequence'
import type { PlayRecordingOptions } from './useAudioRecorder'
import type { SpeakOptions } from './useSpeechSynthesis'

interface UseNativeCompareParams {
  speak: (
    text: string,
    accent: Accent,
    rate: number,
    options?: SpeakOptions
  ) => void
  stopSpeaking: () => void
  playRecording: (options?: PlayRecordingOptions) => void
  stopPlayback: () => void
}

export function useNativeCompare({
  speak,
  stopSpeaking,
  playRecording,
  stopPlayback
}: UseNativeCompareParams) {
  const [comparePhase, setComparePhase] = useState<ComparePhase>('idle')
  const phaseRef = useRef<ComparePhase>('idle')

  const updatePhase = useCallback((nextPhase: ComparePhase) => {
    phaseRef.current = nextPhase
    setComparePhase(nextPhase)
  }, [])

  const stopCompare = useCallback(() => {
    if (phaseRef.current === 'idle') return
    updatePhase(transitionComparePhase(phaseRef.current, 'stop'))
    stopSpeaking()
    stopPlayback()
  }, [stopPlayback, stopSpeaking, updatePhase])

  const startCompare = useCallback(
    (text: string, accent: Accent, rate: SupportedPlaybackRate) => {
      const trimmed = text.trim()
      if (!trimmed) return

      stopSpeaking()
      stopPlayback()
      updatePhase(transitionComparePhase(phaseRef.current, 'start'))

      speak(trimmed, accent, rate, {
        onEnded: () => {
          const afterNative = transitionComparePhase(phaseRef.current, 'native_ended')
          if (afterNative !== 'user') return
          updatePhase('user')
          playRecording({
            onEnded: () => {
              updatePhase(transitionComparePhase(phaseRef.current, 'user_ended'))
            },
            onError: () => {
              updatePhase(transitionComparePhase(phaseRef.current, 'stop'))
            }
          })
        },
        onError: () => {
          updatePhase(transitionComparePhase(phaseRef.current, 'stop'))
        }
      })
    },
    [playRecording, speak, stopPlayback, stopSpeaking, updatePhase]
  )

  const toggleCompare = useCallback(
    (text: string, accent: Accent, rate: SupportedPlaybackRate) => {
      if (phaseRef.current !== 'idle') {
        stopCompare()
        return
      }
      startCompare(text, accent, rate)
    },
    [startCompare, stopCompare]
  )

  useEffect(() => stopCompare, [stopCompare])

  return {
    comparePhase,
    isComparing: comparePhase !== 'idle',
    startCompare,
    stopCompare,
    toggleCompare
  }
}
