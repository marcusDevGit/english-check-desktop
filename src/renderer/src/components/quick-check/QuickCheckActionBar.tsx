import { Mic, Sparkles, Square } from 'lucide-react'
import type { Translations } from '../../i18n/translations'
import type { QuickMode } from './QuickCheckHeader'

interface QuickCheckActionBarProps {
  mode: QuickMode
  phrase: string
  isRecording: boolean
  hasAudioBytes: boolean
  liveSamples: number[]
  isAnalyzing: boolean
  onToggleRecording: () => void
  onAnalyzePronunciation: () => void
  onCheckGrammar: () => void
  t: Translations['quickCheck']
}

export function QuickCheckActionBar({
  mode,
  phrase,
  isRecording,
  hasAudioBytes,
  liveSamples,
  isAnalyzing,
  onToggleRecording,
  onAnalyzePronunciation,
  onCheckGrammar,
  t
}: QuickCheckActionBarProps) {
  return (
    <div className="flex items-center justify-between gap-2">
      {mode === 'pronunciation' ? (
        <>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onToggleRecording}
              aria-label={isRecording ? t.stopAria : t.recordAria}
              className={`flex h-8 w-8 items-center justify-center rounded-full shadow transition-transform active:scale-95 ${
                isRecording
                  ? 'animate-pulse bg-error-container text-on-error-container'
                  : 'bg-secondary-container text-on-secondary-container'
              }`}
            >
              {isRecording ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </button>

            <div className="flex h-5 items-center gap-0.5">
              {(liveSamples.length > 0
                ? liveSamples.slice(-16)
                : Array.from({ length: 16 }, () => 0.15)
              ).map((sample, idx) => (
                <span
                  key={idx}
                  style={{ height: `${Math.max(20, Math.round(sample * 100))}%` }}
                  className={`w-1 rounded-full transition-all ${
                    isRecording ? 'bg-primary' : 'bg-surface-variant'
                  }`}
                />
              ))}
            </div>

            <span className="font-mono text-[10px] text-outline">
              {isRecording ? t.listening : hasAudioBytes ? t.audioReady : t.clickMic}
            </span>
          </div>

          <button
            type="button"
            disabled={!phrase.trim() || !hasAudioBytes || isRecording || isAnalyzing}
            title={hasAudioBytes && !phrase.trim() ? t.placeholderPron : undefined}
            onClick={onAnalyzePronunciation}
            className="flex items-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isAnalyzing ? t.analyzing : t.analyze}</span>
          </button>
        </>
      ) : (
        <>
          <span className="font-mono text-[10px] text-outline">
            {t.pressEnter}{' '}
            <kbd className="rounded bg-surface-container-high px-1 py-0.5 text-on-surface">
              {t.enterKey}
            </kbd>{' '}
            {t.toEvaluate}
          </span>
          <button
            type="button"
            disabled={!phrase.trim() || isAnalyzing}
            onClick={onCheckGrammar}
            className="flex items-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{isAnalyzing ? t.checking : t.checkGrammar}</span>
          </button>
        </>
      )}
    </div>
  )
}
