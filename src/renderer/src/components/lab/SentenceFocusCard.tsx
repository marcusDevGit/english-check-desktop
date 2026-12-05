import type { Accent, AppLanguage, PracticeItem } from '../../../../shared/ipc-contracts'
import { getTranslations } from '../../i18n/translations'
import type { AudioCaptureQuality } from '../../utils/audio-input-quality'
import type { ComparePhase, SupportedPlaybackRate } from '../../utils/audio-playback-sequence'
import { RecordingStageControls } from './RecordingStageControls'
import { SentenceMetaHeader } from './SentenceMetaHeader'
import { SentencePromptDisplay } from './SentencePromptDisplay'

interface SentenceFocusCardProps {
  language: AppLanguage
  item: PracticeItem | null
  accent: Accent
  playbackRate: SupportedPlaybackRate
  onChangePlaybackRate: (rate: SupportedPlaybackRate) => void
  isSpeaking: boolean
  isLoadingAudio?: boolean
  isLooping: boolean
  onToggleLoop: () => void
  onToggleSpeak: () => void
  activeVoiceLabel: string | null
  isSentenceHidden: boolean
  onToggleHideSentence: () => void
  recallAnswer: string
  onChangeRecallAnswer: (value: string) => void
  isEvaluatingRecall: boolean
  onEvaluateRecall: () => void
  isRecording: boolean
  isPlayingRecording: boolean
  comparePhase: ComparePhase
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
}

export function SentenceFocusCard({
  language,
  item,
  playbackRate,
  onChangePlaybackRate,
  isSpeaking,
  isLoadingAudio = false,
  isLooping,
  onToggleLoop,
  onToggleSpeak,
  activeVoiceLabel,
  isSentenceHidden,
  onToggleHideSentence,
  recallAnswer,
  onChangeRecallAnswer,
  isEvaluatingRecall,
  onEvaluateRecall,
  isRecording,
  isPlayingRecording,
  comparePhase,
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
  onAnalyze
}: SentenceFocusCardProps) {
  const translations = getTranslations(language)
  const t = translations.lab
  const tTracks = translations.tracks

  return (
    <section className="relative z-10 flex w-full flex-col gap-2.5 overflow-hidden rounded-2xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-xl">
      <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-80" />

      <SentenceMetaHeader
        item={item}
        isSentenceHidden={isSentenceHidden}
        onToggleHideSentence={onToggleHideSentence}
        t={t}
        tTracks={tTracks}
      />

      <SentencePromptDisplay
        item={item}
        playbackRate={playbackRate}
        onChangePlaybackRate={onChangePlaybackRate}
        isSpeaking={isSpeaking}
        isLoadingAudio={isLoadingAudio}
        isLooping={isLooping}
        onToggleLoop={onToggleLoop}
        onToggleSpeak={onToggleSpeak}
        isSentenceHidden={isSentenceHidden}
        onToggleHideSentence={onToggleHideSentence}
        recallAnswer={recallAnswer}
        onChangeRecallAnswer={onChangeRecallAnswer}
        isEvaluatingRecall={isEvaluatingRecall}
        onEvaluateRecall={onEvaluateRecall}
        t={t}
        tTracks={tTracks}
      />

      <RecordingStageControls
        language={language}
        activeVoiceLabel={activeVoiceLabel}
        isRecording={isRecording}
        isPlayingRecording={isPlayingRecording}
        comparePhase={comparePhase}
        hasTargetText={Boolean(item?.sentence)}
        liveSamples={liveSamples}
        recordedPeaks={recordedPeaks}
        durationMs={durationMs}
        hasAudioBytes={hasAudioBytes}
        mimeType={mimeType}
        captureQuality={captureQuality}
        isAnalyzing={isAnalyzing}
        onToggleRecording={onToggleRecording}
        onTogglePlayRecording={onTogglePlayRecording}
        onToggleCompare={onToggleCompare}
        onRetry={onRetry}
        onAnalyze={onAnalyze}
        t={t}
      />
    </section>
  )
}
