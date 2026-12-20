import { ArrowRight, RotateCcw } from 'lucide-react'
import type {
  AppLanguage,
  RecognitionProbe,
  SegmentationProbe
} from '../../../../../shared/ipc-contracts'
import { getTranslations } from '../../../i18n/translations'
import { DiagnosticAudioPlayer } from './DiagnosticAudioPlayer'

interface RecognitionStepProps {
  language: AppLanguage
  probe: RecognitionProbe
  chips: readonly string[]
  selectedWords: readonly string[]
  checked: boolean
  result: {
    score: number
    truePositives: number
    falsePositives: number
    missed: number
    totalTargets: number
  }
  isLoadingAudio: boolean
  isSpeaking: boolean
  replaysCount: number
  onPlayAudio: () => void
  onToggleWord: (word: string) => void
  onCheck: () => void
  onNext: () => void
}

export function RecognitionStep({
  language,
  probe,
  chips,
  selectedWords,
  checked,
  result,
  isLoadingAudio,
  isSpeaking,
  replaysCount,
  onPlayAudio,
  onToggleWord,
  onCheck,
  onNext
}: RecognitionStepProps) {
  const t = getTranslations(language).listening.diagnostic

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 rounded-2xl border border-surface-container-high bg-surface-container-low p-5 shadow-lg">
      <div className="text-center">
        <h3 className="text-sm font-semibold text-on-surface">{t.recognitionPrompt}</h3>
        <p className="mt-1 text-[11px] text-on-surface-variant">{t.recognitionHint}</p>
      </div>

      <DiagnosticAudioPlayer
        isLoadingAudio={isLoadingAudio}
        isSpeaking={isSpeaking}
        replaysCount={replaysCount}
        idleLabel={t.listenAt1x}
        loadingLabel={t.loadingAudio}
        stopLabel={t.stopAudio}
        replaysLabel={t.replaysLabel}
        onTogglePlay={onPlayAudio}
      />

      <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-surface-container-high bg-surface-container-lowest p-4 sm:grid-cols-3">
        {chips.map((word) => {
          const isSelected = selectedWords.includes(word)
          const isTarget = probe.targetWords.includes(word)
          let chipClass =
            'border-surface-container-high bg-surface-container text-on-surface hover:border-primary/60'

          if (!checked && isSelected) {
            chipClass = 'border-primary bg-primary text-on-primary shadow-sm'
          } else if (checked) {
            if (isTarget && isSelected) {
              chipClass = 'border-secondary bg-secondary/20 text-secondary font-semibold'
            } else if (!isTarget && isSelected) {
              chipClass = 'border-error bg-error-container/30 text-error line-through'
            } else if (isTarget && !isSelected) {
              chipClass =
                'border-dashed border-tertiary bg-tertiary/10 text-tertiary font-medium'
            } else {
              chipClass = 'border-surface-container-high/40 bg-surface-container/30 text-outline'
            }
          }

          return (
            <button
              key={word}
              type="button"
              disabled={checked}
              onClick={() => onToggleWord(word)}
              className={`rounded-xl border px-3 py-2.5 text-center text-xs font-medium transition-all ${chipClass}`}
            >
              {word}
            </button>
          )
        })}
      </div>

      {checked && (
        <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-surface-container-lowest p-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-xs font-bold text-primary">
              {t.dimensionNames.recognition}: {result.score}%
            </span>
            <div className="flex flex-wrap gap-2 font-mono text-[10px]">
              <span className="text-secondary">
                {t.correctBadge}: {result.truePositives}/{result.totalTargets}
              </span>
              <span className="text-error">
                {t.wrongBadge}: {result.falsePositives}
              </span>
              <span className="text-tertiary">
                {t.missedBadge}: {result.missed}
              </span>
            </div>
          </div>
          <p className="text-xs font-medium text-on-surface">
            <span className="text-outline">{t.expectedSentenceLabel} </span>“
            {probe.audioText}”
          </p>
          <p className="text-[11px] text-on-surface-variant">{probe.translationPt}</p>
          <p className="rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] text-primary">
            {probe.tipPt}
          </p>
        </div>
      )}

      <div className="flex justify-end">
        {!checked ? (
          <button
            type="button"
            disabled={selectedWords.length === 0}
            onClick={onCheck}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t.checkStepBtn}
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
          >
            <span>{t.nextStepBtn}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  )
}

interface SegmentationStepProps {
  language: AppLanguage
  probe: SegmentationProbe
  chips: readonly string[]
  selectedChunks: readonly string[]
  checked: boolean
  result: { score: number; correctPositions: number; totalChunks: number }
  isLoadingAudio: boolean
  isSpeaking: boolean
  replaysCount: number
  onPlayAudio: () => void
  onAppendChunk: (chunk: string) => void
  onRemoveAt: (index: number) => void
  onClear: () => void
  onCheck: () => void
  onNext: () => void
}

export function SegmentationStep({
  language,
  probe,
  chips,
  selectedChunks,
  checked,
  result,
  isLoadingAudio,
  isSpeaking,
  replaysCount,
  onPlayAudio,
  onAppendChunk,
  onRemoveAt,
  onClear,
  onCheck,
  onNext
}: SegmentationStepProps) {
  const t = getTranslations(language).listening.diagnostic

  return (
    <section className="mx-auto flex w-full max-w-2xl flex-col gap-4 rounded-2xl border border-surface-container-high bg-surface-container-low p-5 shadow-lg">
      <div className="text-center">
        <h3 className="text-sm font-semibold text-on-surface">{t.segmentationPrompt}</h3>
        <p className="mt-1 text-[11px] text-on-surface-variant">{t.segmentationHint}</p>
      </div>

      <DiagnosticAudioPlayer
        isLoadingAudio={isLoadingAudio}
        isSpeaking={isSpeaking}
        replaysCount={replaysCount}
        idleLabel={t.listenAt1x}
        loadingLabel={t.loadingAudio}
        stopLabel={t.stopAudio}
        replaysLabel={t.replaysLabel}
        onTogglePlay={onPlayAudio}
      />

      <div className="flex flex-col gap-2 rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-semibold text-outline uppercase">
            {t.selectedOrderLabel} ({selectedChunks.length}/{probe.orderedChunks.length})
          </span>
          {!checked && selectedChunks.length > 0 && (
            <button
              type="button"
              onClick={onClear}
              className="flex items-center gap-1 text-[10px] text-outline hover:text-on-surface"
            >
              <RotateCcw className="h-3 w-3" />
              <span>{t.clearSelection}</span>
            </button>
          )}
        </div>
        <div className="flex min-h-[44px] flex-wrap items-center gap-1.5">
          {selectedChunks.map((chunk, idx) => {
            const matchesPos =
              probe.orderedChunks[idx]?.toLowerCase() === chunk.toLowerCase()
            return (
              <button
                key={`${chunk}-${idx}`}
                type="button"
                disabled={checked}
                onClick={() => onRemoveAt(idx)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                  !checked
                    ? 'border-primary bg-primary/15 text-primary hover:bg-error/15 hover:text-error'
                    : matchesPos
                      ? 'border-secondary bg-secondary/20 text-secondary'
                      : 'border-error bg-error-container/30 text-error'
                }`}
              >
                <span className="mr-1 font-mono text-[10px] opacity-70">{idx + 1}.</span>
                {chunk}
              </button>
            )
          })}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        {chips.map((chunk) => {
          const alreadyUsed = selectedChunks.includes(chunk)
          return (
            <button
              key={chunk}
              type="button"
              disabled={checked || alreadyUsed}
              onClick={() => onAppendChunk(chunk)}
              className={`rounded-xl border px-3 py-2 text-xs font-medium transition-all ${
                alreadyUsed
                  ? 'border-surface-container-high/40 bg-surface-container/30 text-outline opacity-40'
                  : 'border-surface-container-high bg-surface-container text-on-surface hover:border-primary/60 hover:text-primary'
              }`}
            >
              {chunk}
            </button>
          )
        })}
      </div>

      {checked && (
        <div className="flex flex-col gap-2 rounded-xl border border-primary/25 bg-surface-container-lowest p-3.5">
          <span className="font-mono text-xs font-bold text-primary">
            {t.dimensionNames.segmentation}: {result.score}% ({result.correctPositions}/
            {result.totalChunks})
          </span>
          <div className="flex flex-wrap gap-1.5">
            {probe.orderedChunks.map((chunk, idx) => (
              <span
                key={chunk}
                className="rounded-md bg-secondary/15 px-2 py-1 text-xs font-medium text-secondary"
              >
                {idx + 1}. {chunk}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-on-surface-variant">{probe.translationPt}</p>
          <p className="rounded-lg bg-primary/10 px-2.5 py-1.5 text-[11px] text-primary">
            {probe.connectedSpeechTipPt}
          </p>
        </div>
      )}

      <div className="flex justify-end">
        {!checked ? (
          <button
            type="button"
            disabled={selectedChunks.length === 0}
            onClick={onCheck}
            className="rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {t.checkStepBtn}
          </button>
        ) : (
          <button
            type="button"
            onClick={onNext}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-on-primary hover:brightness-110"
          >
            <span>{t.nextStepBtn}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </section>
  )
}
