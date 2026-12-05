import { Check, Copy } from 'lucide-react'
import type {
  AnalyzePronunciationResponse,
  CheckGrammarResponse
} from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'
import type { QuickMode } from './QuickCheckHeader'

interface QuickCheckResultDrawerProps {
  mode: QuickMode
  errorText: string | null
  pronunciationResult: AnalyzePronunciationResponse | null
  grammarResult: CheckGrammarResponse | null
  copied: boolean
  onCopyCorrected: (text: string) => void
  t: Translations['quickCheck']
}

export function QuickCheckResultDrawer({
  mode,
  errorText,
  pronunciationResult,
  grammarResult,
  copied,
  onCopyCorrected,
  t
}: QuickCheckResultDrawerProps) {
  return (
    <div className="min-h-[88px] flex-1 select-text overflow-y-auto rounded-xl border border-surface-container-high bg-surface-container-lowest p-2.5">
      {errorText ? (
        <p className="text-[11px] leading-relaxed text-error">{errorText}</p>
      ) : mode === 'pronunciation' ? (
        pronunciationResult ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded bg-secondary-container/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-secondary">
                  {pronunciationResult.overallScore}%
                </span>
                {pronunciationResult.words.map((w, idx) => (
                  <span
                    key={`${w.word}-${idx}`}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                      w.status === 'accurate'
                        ? 'bg-surface-container text-secondary'
                        : w.status === 'stress_issue'
                          ? 'bg-tertiary-container/20 text-tertiary'
                          : 'bg-error-container/25 text-error'
                    }`}
                  >
                    {w.word}
                  </span>
                ))}
              </div>
              <button
                type="button"
                onClick={() =>
                  onCopyCorrected(
                    `${pronunciationResult.overallScore}% — ${pronunciationResult.articulatoryTip}`
                  )
                }
                className="flex shrink-0 items-center gap-1 rounded bg-surface-container px-1.5 py-0.5 text-[10px] text-primary hover:bg-surface-container-high"
              >
                {copied ? <Check className="h-3 w-3 text-secondary" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? t.copied : t.copyFix}</span>
              </button>
            </div>
            <p className="text-[11px] leading-snug text-on-surface-variant">
              {pronunciationResult.articulatoryTip}
            </p>
          </div>
        ) : (
          <p className="text-[11px] text-outline">{t.emptyPron}</p>
        )
      ) : grammarResult ? (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="rounded bg-secondary-container/25 px-1.5 py-0.5 font-mono text-[10px] font-bold text-secondary">
              {grammarResult.naturalnessScore}% {t.natural}
            </span>
            <button
              type="button"
              onClick={() => onCopyCorrected(grammarResult.correctedText)}
              className="flex items-center gap-1 rounded bg-surface-container px-1.5 py-0.5 text-[10px] text-primary hover:bg-surface-container-high"
            >
              {copied ? <Check className="h-3 w-3 text-secondary" /> : <Copy className="h-3 w-3" />}
              <span>{copied ? t.copied : t.copyFix}</span>
            </button>
          </div>
          <p className="text-xs font-medium text-on-surface">
            {grammarResult.correctedText}
          </p>
          {grammarResult.explanations[0] && (
            <p className="text-[10px] leading-snug text-on-surface-variant">
              {grammarResult.explanations[0].detail}
            </p>
          )}
        </div>
      ) : (
        <p className="text-[11px] text-outline">{t.emptyGrammar}</p>
      )}
    </div>
  )
}
