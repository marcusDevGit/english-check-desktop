import { ArrowLeftRight, Mic, Play, RotateCcw, Sparkles, Square } from 'lucide-react'
import type { AppLanguage } from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'
import type { AudioCaptureQuality } from '../../utils/audio-input-quality'
import type { ComparePhase } from '../../utils/audio-playback-sequence'
import { MicInputWarningBanner } from '../audio/MicInputWarningBanner'
import { WaveformCanvas } from '../audio/WaveformCanvas'

interface RecordingStageControlsProps {
  language: AppLanguage
  activeVoiceLabel: string | null
  isRecording: boolean
  isPlayingRecording: boolean
  comparePhase: ComparePhase
  hasTargetText: boolean
  liveSamples: number[]
  recordedPeaks: number[]
  durationMs: number
  hasAudioBytes: boolean
  mimeType: string | null
  captureQuality: AudioCaptureQuality | null
  isAnalyzing: boolean
  onToggleRecording: () => void
  onTogglePlayRecording: () => void
  onToggleCompare: () => void
  onRetry: () => void
  onAnalyze: () => void
  t: Translations['lab']
}

function formatDuration(ms: number): string {
  const totalSeconds = ms / 1000
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = (totalSeconds % 60).toFixed(2).padStart(5, '0')
  return `${String(minutes).padStart(2, '0')}:${seconds}`
}

export function RecordingStageControls({
  language,
  activeVoiceLabel,
  isRecording,
  isPlayingRecording,
  comparePhase,
  hasTargetText,
  liveSamples,
  recordedPeaks,
  durationMs,
  hasAudioBytes,
  mimeType,
  captureQuality,
  isAnalyzing,
  onToggleRecording,
  onTogglePlayRecording,
  onToggleCompare,
  onRetry,
  onAnalyze,
  t
}: RecordingStageControlsProps) {
  const isComparing = comparePhase !== 'idle'
  const compareLabel =
    comparePhase === 'native'
      ? t.comparingNative
      : comparePhase === 'user'
        ? t.comparingUser
        : t.compareSequence
  return (
    <>
      <div className="relative flex w-full flex-col gap-1 overflow-hidden rounded-xl bg-surface-container-lowest px-3 py-2 shadow-inner">
        <div className="flex items-center justify-between font-mono text-[10px] text-outline">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1.5 text-secondary">
              <span
                className={`h-2 w-2 rounded-full ${
                  isRecording ? 'animate-pulse bg-error' : 'bg-secondary'
                }`}
              />
              {isRecording
                ? t.recordingLive
                : hasAudioBytes
                  ? `${t.captured} (${mimeType ?? 'audio/webm'})`
                  : t.micReady}
            </span>
            {activeVoiceLabel && (
              <span className="hidden text-[10px] text-outline/80 md:inline">
                TTS: {activeVoiceLabel}
              </span>
            )}
          </div>

          <span className="font-semibold text-on-surface">
            {formatDuration(durationMs)}
          </span>
        </div>

        <WaveformCanvas
          isRecording={isRecording}
          liveSamples={liveSamples}
          recordedPeaks={recordedPeaks}
          standbyLabel={t.standbyHint}
        />
      </div>

      {!isRecording && hasAudioBytes && (
        <MicInputWarningBanner language={language} captureQuality={captureQuality} />
      )}

      <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
        <div className="order-2 flex items-center gap-2 sm:order-1">
          <button
            type="button"
            disabled={!hasAudioBytes || isRecording}
            onClick={onTogglePlayRecording}
            className="flex items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-xs font-medium text-on-surface shadow-sm transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40"
          >
            {isPlayingRecording ? (
              <Square className="h-3.5 w-3.5 text-secondary" />
            ) : (
              <Play className="h-3.5 w-3.5 text-secondary" />
            )}
            <span>{isPlayingRecording ? t.stopPlayback : t.playRecording}</span>
          </button>

          <button
            type="button"
            disabled={!hasAudioBytes || !hasTargetText || isRecording}
            onClick={onToggleCompare}
            title={isComparing ? t.stopCompare : t.compareSequence}
            className={
              isComparing
                ? 'flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/15 px-3 py-1.5 text-xs font-semibold text-primary shadow-sm transition-colors disabled:cursor-not-allowed disabled:opacity-40'
                : 'flex items-center gap-1.5 rounded-lg bg-surface-container px-3 py-1.5 text-xs font-medium text-primary shadow-sm transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40'
            }
          >
            {isComparing ? (
              <Square className="h-3 w-3 fill-current" />
            ) : (
              <ArrowLeftRight className="h-3.5 w-3.5" />
            )}
            <span>{compareLabel}</span>
          </button>

          <button
            type="button"
            disabled={!hasAudioBytes || isRecording}
            onClick={onRetry}
            title="R"
            aria-label={t.retryAria}
            className="flex items-center gap-1 rounded-lg bg-surface-container px-2.5 py-1.5 text-xs font-medium text-on-surface transition-colors hover:bg-surface-container-high disabled:cursor-not-allowed disabled:opacity-40"
          >
            <RotateCcw className="h-3.5 w-3.5 text-outline" />
            <span>{t.retry}</span>
            <kbd aria-hidden="true" className="ml-0.5 font-mono text-[9px] opacity-60">R</kbd>
          </button>
        </div>

        <div className="order-1 flex flex-col items-center gap-1 sm:order-2">
          <div className="group relative">
            <div
              className={`absolute -inset-1.5 rounded-full blur-md transition duration-300 ${
                isRecording
                  ? 'animate-pulse bg-error/45'
                  : 'bg-secondary/30 group-hover:bg-secondary/50'
              }`}
            />
            <button
              type="button"
              onClick={onToggleRecording}
              aria-label={isRecording ? t.stopAria : t.recordAria}
              className={`relative flex h-11 w-11 items-center justify-center rounded-full shadow-lg transition-transform hover:scale-105 active:scale-95 ${
                isRecording
                  ? 'bg-error-container text-on-error-container'
                  : 'bg-secondary-container text-on-secondary-container'
              }`}
            >
              {isRecording ? (
                <Square className="h-4 w-4 fill-current" />
              ) : (
                <Mic className="h-5 w-5" />
              )}
            </button>
          </div>
          <div className="flex items-center gap-1 text-[10px] text-outline">
            <span>{t.press}</span>
            <kbd className="rounded bg-surface-container-high px-1.5 py-0.5 font-mono text-[9px] text-on-surface">
              {t.spacebar}
            </kbd>
            <span>{isRecording ? t.toStop : t.toRecord}</span>
          </div>
        </div>

        <div className="order-3 flex items-center">
          <button
            type="button"
            disabled={!hasAudioBytes || isRecording || isAnalyzing}
            onClick={onAnalyze}
            className="flex items-center gap-1.5 rounded-lg bg-primary-container px-3.5 py-1.5 text-xs font-semibold text-on-primary-container shadow-sm transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isAnalyzing ? t.analyzing : t.analyze}</span>
          </button>
        </div>
      </div>
    </>
  )
}
