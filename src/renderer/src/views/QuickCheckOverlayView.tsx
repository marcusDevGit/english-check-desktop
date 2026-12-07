import { Volume2 } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import type {
  Accent,
  AnalyzePronunciationResponse,
  AppLanguage,
  CheckGrammarResponse
} from '../../../shared/ipc-contracts'
import { MicInputWarningBanner } from '../components/audio/MicInputWarningBanner'
import { PlaybackRateSwitch } from '../components/audio/PlaybackRateSwitch'
import { QuickCheckActionBar } from '../components/quick-check/QuickCheckActionBar'
import {
  QuickCheckHeader,
  type QuickMode
} from '../components/quick-check/QuickCheckHeader'
import { QuickCheckResultDrawer } from '../components/quick-check/QuickCheckResultDrawer'
import { useAudioRecorder } from '../hooks/useAudioRecorder'
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis'
import { getTranslations } from '../i18n/translations'
import type { SupportedPlaybackRate } from '../utils/audio-playback-sequence'

interface QuickCheckOverlayViewProps {
  language: AppLanguage
}

export function QuickCheckOverlayView({ language }: QuickCheckOverlayViewProps) {
  const t = getTranslations(language).quickCheck

  const [mode, setMode] = useState<QuickMode>('pronunciation')
  const [accent, setAccent] = useState<Accent>('US')
  const [playbackRate, setPlaybackRate] = useState<SupportedPlaybackRate>(1.0)
  const [phrase, setPhrase] = useState('Schedule the architecture review')
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [pronunciationResult, setPronunciationResult] =
    useState<AnalyzePronunciationResponse | null>(null)
  const [grammarResult, setGrammarResult] = useState<CheckGrammarResponse | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  const recorder = useAudioRecorder(language)
  const tts = useSpeechSynthesis(accent, language)

  useEffect(() => {
    document.documentElement.style.background = 'transparent'
    document.body.style.background = 'transparent'
    return () => {
      document.documentElement.style.background = ''
      document.body.style.background = ''
    }
  }, [])

  const handleCloseOverlay = useCallback(() => {
    tts.stopSpeaking()
    if (recorder.isRecording) {
      recorder.stopRecording()
    }
    recorder.clearRecording()
    setErrorMessage(null)
    void window.englishChecks.hideQuickCheck()
  }, [recorder, tts])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') {
        event.preventDefault()
        handleCloseOverlay()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleCloseOverlay])

  const handleAnalyzePronunciation = useCallback(async () => {
    if (
      !phrase.trim() ||
      !recorder.audioBytes ||
      recorder.audioBytes.byteLength === 0 ||
      !recorder.mimeType ||
      isAnalyzing
    ) {
      return
    }

    setIsAnalyzing(true)
    setErrorMessage(null)
    try {
      const res = await window.englishChecks.analyzePronunciation({
        audio: recorder.audioBytes,
        mimeType: recorder.mimeType,
        targetText: phrase.trim(),
        accent,
        durationSeconds: Math.max(1, Math.round(recorder.durationMs / 1000))
      })

      if (res.ok) {
        setPronunciationResult(res.data)
      } else {
        setErrorMessage(res.error)
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unexpected pronunciation analysis error.'
      )
    } finally {
      setIsAnalyzing(false)
    }
  }, [accent, isAnalyzing, phrase, recorder.audioBytes, recorder.durationMs, recorder.mimeType])

  const handleCheckGrammar = useCallback(async () => {
    if (!phrase.trim() || isAnalyzing) return

    setIsAnalyzing(true)
    setErrorMessage(null)
    try {
      const res = await window.englishChecks.checkGrammar({
        text: phrase.trim(),
        context: 'work_tech'
      })

      if (res.ok) {
        setGrammarResult(res.data)
      } else {
        setErrorMessage(res.error)
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unexpected grammar check error.'
      )
    } finally {
      setIsAnalyzing(false)
    }
  }, [isAnalyzing, phrase])

  const copyCorrected = (text: string): void => {
    void navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 1400)
  }

  const hasValidAudio = Boolean(recorder.audioBytes && recorder.audioBytes.byteLength > 0)

  return (
    <div className="h-screen w-screen overflow-hidden bg-transparent p-1.5 select-none">
      <div className="flex h-full w-full flex-col justify-between gap-2 rounded-2xl border border-primary/40 bg-surface-container-low/95 p-3 shadow-2xl backdrop-blur-xl">
        <QuickCheckHeader
          mode={mode}
          accent={accent}
          onSelectMode={(nextMode) => {
            setMode(nextMode)
            setErrorMessage(null)
          }}
          onToggleAccent={() => setAccent((prev) => (prev === 'US' ? 'UK' : 'US'))}
          onClose={handleCloseOverlay}
          t={t}
        />

        <div className="flex items-center gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest px-3 py-2">
          <input
            type="text"
            value={phrase}
            onChange={(e) => setPhrase(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && mode === 'grammar') {
                e.preventDefault()
                void handleCheckGrammar()
              }
            }}
            placeholder={
              mode === 'pronunciation' ? t.placeholderPron : t.placeholderGrammar
            }
            className="min-w-0 flex-1 bg-transparent text-xs text-on-surface placeholder:text-outline/60 focus:outline-none"
          />
          <button
            type="button"
            onClick={() => {
              if (!phrase.trim()) return
              if (tts.isSpeaking) {
                tts.stopSpeaking()
              } else {
                tts.speak(phrase.trim(), accent, playbackRate)
              }
            }}
            title={t.listenNative}
            className="shrink-0 rounded-lg bg-surface-container p-1.5 text-primary transition-colors hover:bg-surface-container-high"
          >
            <Volume2 className="h-3.5 w-3.5" />
          </button>
          {mode === 'pronunciation' && (
            <PlaybackRateSwitch
              rate={playbackRate}
              onChange={setPlaybackRate}
              className="shrink-0"
            />
          )}
        </div>

        <QuickCheckActionBar
          mode={mode}
          phrase={phrase}
          isRecording={recorder.isRecording}
          hasAudioBytes={hasValidAudio}
          liveSamples={recorder.liveSamples}
          isAnalyzing={isAnalyzing}
          onToggleRecording={() => void recorder.toggleRecording()}
          onAnalyzePronunciation={() => void handleAnalyzePronunciation()}
          onCheckGrammar={() => void handleCheckGrammar()}
          t={t}
        />

        {mode === 'pronunciation' && !recorder.isRecording && hasValidAudio && (
          <MicInputWarningBanner
            language={language}
            captureQuality={recorder.captureQuality}
            compact
          />
        )}

        <QuickCheckResultDrawer
          mode={mode}
          errorText={errorMessage ?? recorder.error}
          pronunciationResult={pronunciationResult}
          grammarResult={grammarResult}
          copied={copied}
          onCopyCorrected={copyCorrected}
          t={t}
        />
      </div>
    </div>
  )
}
