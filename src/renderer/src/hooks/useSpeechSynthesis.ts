import { useCallback, useEffect, useRef, useState } from 'react'
import type { Accent, AppLanguage, VoiceVariant } from '../../../shared/ipc-contracts'
import { getTranslations } from '../i18n/translations'
import { SHADOWING_LOOP_GAP_MS } from '../utils/audio-playback-sequence'

export type SpeechPlaybackSource = 'offline-neural' | 'speech-synthesis'

export interface SpeakOptions {
  loop?: boolean
  voiceVariant?: VoiceVariant
  onEnded?: () => void
  onError?: () => void
}

interface UseSpeechSynthesisResult {
  isSpeaking: boolean
  isLoadingAudio: boolean
  voiceWarning: string | null
  activeVoiceLabel: string | null
  audioSource: SpeechPlaybackSource
  speak: (
    text: string,
    accent: Accent,
    rate: number,
    options?: SpeakOptions
  ) => void
  stopSpeaking: () => void
}

function findBestVoice(
  voices: SpeechSynthesisVoice[],
  accent: Accent
): SpeechSynthesisVoice | null {
  const targetLang = accent === 'UK' ? 'en-gb' : 'en-us'
  const exact = voices.find((v) => v.lang.toLowerCase() === targetLang)
  if (exact) return exact

  const englishFallback = voices.find((v) => v.lang.toLowerCase().startsWith('en'))
  return englishFallback ?? null
}

export function useSpeechSynthesis(
  accent: Accent,
  language: AppLanguage = 'pt-BR'
): UseSpeechSynthesisResult {
  const t = getTranslations(language).hooks
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [isSpeaking, setIsSpeaking] = useState(false)
  const [isLoadingAudio, setIsLoadingAudio] = useState(false)
  const [offlineVoiceLabel, setOfflineVoiceLabel] = useState<string | null>(null)
  const [audioSource, setAudioSource] = useState<SpeechPlaybackSource>('speech-synthesis')

  const audioElementRef = useRef<HTMLAudioElement | null>(null)
  const objectUrlRef = useRef<string | null>(null)
  const loopTimerRef = useRef<number | null>(null)
  const sapiStartTimerRef = useRef<number | null>(null)
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null)
  const requestSeqRef = useRef(0)

  const clearLoopTimer = useCallback(() => {
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current)
      loopTimerRef.current = null
    }
  }, [])

  const clearSapiStartTimer = useCallback(() => {
    if (sapiStartTimerRef.current !== null) {
      window.clearTimeout(sapiStartTimerRef.current)
      sapiStartTimerRef.current = null
    }
  }, [])

  const cleanupOfflineAudio = useCallback(() => {
    clearLoopTimer()
    clearSapiStartTimer()
    activeUtteranceRef.current = null
    if (audioElementRef.current) {
      audioElementRef.current.onended = null
      audioElementRef.current.onerror = null
      audioElementRef.current.pause()
      audioElementRef.current.src = ''
      audioElementRef.current = null
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
  }, [clearLoopTimer, clearSapiStartTimer])

  useEffect(() => {
    setOfflineVoiceLabel(null)
  }, [accent])

  useEffect(() => {
    const hasSpeech = typeof window !== 'undefined' && 'speechSynthesis' in window
    const loadVoices = (): void => {
      if (hasSpeech) {
        setVoices(window.speechSynthesis.getVoices())
      }
    }

    if (hasSpeech) {
      loadVoices()
      window.speechSynthesis.addEventListener('voiceschanged', loadVoices)
    }

    return () => {
      requestSeqRef.current += 1
      cleanupOfflineAudio()
      if (hasSpeech) {
        window.speechSynthesis.removeEventListener('voiceschanged', loadVoices)
        window.speechSynthesis.cancel()
      }
    }
  }, [cleanupOfflineAudio])

  const matchedVoice = findBestVoice(voices, accent)
  const sapiVoiceLabel = matchedVoice
    ? `${matchedVoice.name} (${matchedVoice.lang})`
    : null

  let voiceWarning: string | null = null
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    voiceWarning = t.voiceUnavailable
  } else if (voices.length > 0 && !matchedVoice && !offlineVoiceLabel) {
    voiceWarning = t.noEnglishVoice
  }

  const stopSpeaking = useCallback(() => {
    requestSeqRef.current += 1
    cleanupOfflineAudio()
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    setIsLoadingAudio(false)
    setIsSpeaking(false)
  }, [cleanupOfflineAudio])

  const speakWithSapiFallback = useCallback(
    (
      text: string,
      targetAccent: Accent,
      rate: number,
      seq: number,
      options?: SpeakOptions
    ) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsLoadingAudio(false)
        setIsSpeaking(false)
        options?.onError?.()
        return
      }

      setAudioSource('speech-synthesis')
      setOfflineVoiceLabel(null)
      setIsLoadingAudio(false)
      clearSapiStartTimer()

      const synth = window.speechSynthesis
      const needsCancel = synth.speaking || synth.pending
      if (needsCancel) {
        synth.cancel()
      }

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = targetAccent === 'UK' ? 'en-GB' : 'en-US'
      utterance.rate = rate

      const availableVoices = voices.length > 0 ? voices : synth.getVoices()
      const voice = findBestVoice(availableVoices, targetAccent)
      if (voice) {
        utterance.voice = voice
      }

      activeUtteranceRef.current = utterance

      utterance.onstart = () => {
        if (requestSeqRef.current === seq) {
          setIsSpeaking(true)
        }
      }
      utterance.onend = () => {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null
        }
        if (requestSeqRef.current !== seq) return
        if (options?.loop) {
          loopTimerRef.current = window.setTimeout(() => {
            loopTimerRef.current = null
            if (requestSeqRef.current === seq) {
              speakWithSapiFallback(text, targetAccent, rate, seq, options)
            }
          }, SHADOWING_LOOP_GAP_MS)
          return
        }
        setIsSpeaking(false)
        options?.onEnded?.()
      }
      utterance.onerror = () => {
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null
        }
        if (requestSeqRef.current === seq) {
          setIsSpeaking(false)
          options?.onError?.()
        }
      }

      const startUtterance = (): void => {
        if (requestSeqRef.current !== seq) return
        if (synth.paused) {
          synth.resume()
        }
        synth.speak(utterance)
      }

      if (needsCancel) {
        // Delay one short tick after cancel() to avoid Chromium/Windows SAPI dropping the new utterance silently.
        sapiStartTimerRef.current = window.setTimeout(() => {
          sapiStartTimerRef.current = null
          startUtterance()
        }, 40)
      } else {
        startUtterance()
      }
    },
    [clearSapiStartTimer, voices]
  )

  const speak = useCallback(
    (
      text: string,
      targetAccent: Accent,
      rate: number,
      options?: SpeakOptions
    ) => {
      const normalized = text.trim()
      if (!normalized) return

      const seq = requestSeqRef.current + 1
      requestSeqRef.current = seq

      cleanupOfflineAudio()
      if (
        typeof window !== 'undefined' &&
        'speechSynthesis' in window &&
        (window.speechSynthesis.speaking || window.speechSynthesis.pending)
      ) {
        window.speechSynthesis.cancel()
      }
      setOfflineVoiceLabel(null)
      setIsSpeaking(false)

      const api = typeof window !== 'undefined' ? window.englishChecks : undefined
      if (!api?.getOfflineAudio) {
        speakWithSapiFallback(normalized, targetAccent, rate, seq, options)
        return
      }

      setIsLoadingAudio(true)

      void api
        .getOfflineAudio({
          text: normalized,
          accent: targetAccent,
          voiceVariant: options?.voiceVariant
        })
        .then((res) => {
          if (requestSeqRef.current !== seq) return
          setIsLoadingAudio(false)

          if (!res.ok || !res.data || res.data.bytes.byteLength === 0) {
            speakWithSapiFallback(normalized, targetAccent, rate, seq, options)
            return
          }

          const clip = res.data
          const byteCopy = new Uint8Array(clip.bytes.byteLength)
          byteCopy.set(clip.bytes)
          const blob = new Blob([byteCopy.buffer], { type: clip.mimeType })
          const url = URL.createObjectURL(blob)
          const audio = new Audio(url)
          audio.playbackRate = rate
          audio.preservesPitch = true

          objectUrlRef.current = url
          audioElementRef.current = audio

          audio.onended = () => {
            if (requestSeqRef.current !== seq) {
              cleanupOfflineAudio()
              return
            }
            if (options?.loop) {
              loopTimerRef.current = window.setTimeout(() => {
                loopTimerRef.current = null
                if (requestSeqRef.current !== seq || !audioElementRef.current) return
                audioElementRef.current.currentTime = 0
                audioElementRef.current.play().catch(() => {
                  cleanupOfflineAudio()
                  if (requestSeqRef.current === seq) {
                    speakWithSapiFallback(normalized, targetAccent, rate, seq, options)
                  }
                })
              }, SHADOWING_LOOP_GAP_MS)
              return
            }
            setIsSpeaking(false)
            cleanupOfflineAudio()
            options?.onEnded?.()
          }
          audio.onerror = () => {
            cleanupOfflineAudio()
            if (requestSeqRef.current === seq) {
              speakWithSapiFallback(normalized, targetAccent, rate, seq, options)
            }
          }

          setAudioSource('offline-neural')
          setOfflineVoiceLabel(clip.voiceLabel)
          setIsSpeaking(true)

          audio.play().catch(() => {
            cleanupOfflineAudio()
            if (requestSeqRef.current === seq) {
              speakWithSapiFallback(normalized, targetAccent, rate, seq, options)
            }
          })
        })
        .catch(() => {
          if (requestSeqRef.current === seq) {
            setIsLoadingAudio(false)
            speakWithSapiFallback(normalized, targetAccent, rate, seq, options)
          }
        })
    },
    [cleanupOfflineAudio, speakWithSapiFallback]
  )

  return {
    isSpeaking,
    isLoadingAudio,
    voiceWarning,
    activeVoiceLabel: offlineVoiceLabel ?? sapiVoiceLabel,
    audioSource,
    speak,
    stopSpeaking
  }
}
