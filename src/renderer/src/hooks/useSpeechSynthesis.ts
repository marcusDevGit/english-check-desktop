import { useCallback, useEffect, useRef, useState } from 'react'
import type { Accent, AppLanguage } from '../../../shared/ipc-contracts'
import { getTranslations } from '../i18n/translations'

export type SpeechPlaybackSource = 'offline-neural' | 'speech-synthesis'

interface UseSpeechSynthesisResult {
  isSpeaking: boolean
  isLoadingAudio: boolean
  voiceWarning: string | null
  activeVoiceLabel: string | null
  audioSource: SpeechPlaybackSource
  speak: (text: string, accent: Accent, rate: number) => void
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
  const requestSeqRef = useRef(0)

  const cleanupOfflineAudio = useCallback(() => {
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
  }, [])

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
    (text: string, targetAccent: Accent, rate: number) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setIsLoadingAudio(false)
        setIsSpeaking(false)
        return
      }

      setAudioSource('speech-synthesis')
      setOfflineVoiceLabel(null)
      setIsLoadingAudio(false)
      window.speechSynthesis.cancel()

      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = targetAccent === 'UK' ? 'en-GB' : 'en-US'
      utterance.rate = rate

      const voice = findBestVoice(voices, targetAccent)
      if (voice) {
        utterance.voice = voice
      }

      utterance.onstart = () => setIsSpeaking(true)
      utterance.onend = () => setIsSpeaking(false)
      utterance.onerror = () => setIsSpeaking(false)

      window.speechSynthesis.speak(utterance)
    },
    [voices]
  )

  const speak = useCallback(
    (text: string, targetAccent: Accent, rate: number) => {
      const normalized = text.trim()
      if (!normalized) return

      const seq = requestSeqRef.current + 1
      requestSeqRef.current = seq

      cleanupOfflineAudio()
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      setOfflineVoiceLabel(null)
      setIsSpeaking(false)

      const api = typeof window !== 'undefined' ? window.englishChecks : undefined
      if (!api?.getOfflineAudio) {
        speakWithSapiFallback(normalized, targetAccent, rate)
        return
      }

      setIsLoadingAudio(true)

      void api
        .getOfflineAudio({ text: normalized, accent: targetAccent })
        .then((res) => {
          if (requestSeqRef.current !== seq) return
          setIsLoadingAudio(false)

          if (!res.ok || !res.data || res.data.bytes.byteLength === 0) {
            speakWithSapiFallback(normalized, targetAccent, rate)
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
            if (requestSeqRef.current === seq) {
              setIsSpeaking(false)
            }
            cleanupOfflineAudio()
          }
          audio.onerror = () => {
            cleanupOfflineAudio()
            if (requestSeqRef.current === seq) {
              speakWithSapiFallback(normalized, targetAccent, rate)
            }
          }

          setAudioSource('offline-neural')
          setOfflineVoiceLabel(clip.voiceLabel)
          setIsSpeaking(true)

          audio.play().catch(() => {
            cleanupOfflineAudio()
            if (requestSeqRef.current === seq) {
              speakWithSapiFallback(normalized, targetAccent, rate)
            }
          })
        })
        .catch(() => {
          if (requestSeqRef.current === seq) {
            setIsLoadingAudio(false)
            speakWithSapiFallback(normalized, targetAccent, rate)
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
