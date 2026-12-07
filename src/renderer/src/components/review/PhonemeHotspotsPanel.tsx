import { AlertCircle, ArrowUpRight, Check, Volume2 } from 'lucide-react'
import type { AppLanguage, PhonemeError } from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'

interface PhonemeHotspotsPanelProps {
  language: AppLanguage
  errors: PhonemeError[]
  speakingWord: string | null
  resolvingErrorId: number | null
  onSpeakWord: (word: string) => void
  onPracticeWord: (word: string) => void
  onResolveError: (id: number) => void
  t: Translations['review']
}

function formatHotspotDate(iso: string, language: AppLanguage): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return ''
  return parsed.toLocaleDateString(language === 'pt-BR' ? 'pt-BR' : 'en-US', {
    day: '2-digit',
    month: 'short'
  })
}

export function PhonemeHotspotsPanel({
  language,
  errors,
  speakingWord,
  resolvingErrorId,
  onSpeakWord,
  onPracticeWord,
  onResolveError,
  t
}: PhonemeHotspotsPanelProps) {
  return (
    <section className="flex min-h-0 flex-col gap-2.5 overflow-y-auto rounded-2xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-xl lg:col-span-5">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold text-on-surface">
          {t.recurringHotspots}
        </h2>
        <span className="font-mono text-[10px] text-outline">{t.sqliteTracked}</span>
      </div>

      {errors.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-surface-container-high bg-surface-container-lowest/50 p-5 text-center">
          <AlertCircle className="h-5 w-5 text-outline" />
          <p className="mt-2 text-xs font-medium text-on-surface-variant">
            {t.noErrorsTitle}
          </p>
          <p className="mt-1 text-[11px] text-outline">{t.noErrorsHint}</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {errors.map((err) => {
            const isSpeakingThis = speakingWord === err.word
            const isResolving = resolvingErrorId === err.id
            const formattedDate = formatHotspotDate(err.updatedAt, language)
            const issueCountLabel = `${err.occurrences} ${
              err.occurrences === 1 ? t.issueSingular : t.issuesPlural
            }`

            return (
              <div
                key={err.id}
                className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-on-surface">
                      {err.word}
                    </span>
                    <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                      {err.expectedSound}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {formattedDate && (
                      <span className="font-mono text-[10px] text-outline">
                        {formattedDate}
                      </span>
                    )}
                    <span className="rounded-full bg-error-container/30 px-2 py-0.5 font-mono text-[10px] font-semibold text-error">
                      {issueCountLabel}
                    </span>
                  </div>
                </div>

                <p className="mt-1.5 text-[11px] leading-relaxed text-on-surface-variant">
                  {err.userIssue}
                </p>

                <div className="mt-2.5 flex flex-wrap items-center justify-end gap-1.5 border-t border-surface-container-high/40 pt-2">
                  <button
                    type="button"
                    onClick={() => onSpeakWord(err.word)}
                    className={`flex items-center gap-1 rounded-md px-2 py-1 text-[10px] font-medium transition-colors ${
                      isSpeakingThis
                        ? 'bg-primary text-on-primary'
                        : 'bg-surface-container text-on-surface-variant hover:bg-surface-container-high hover:text-on-surface'
                    }`}
                  >
                    <Volume2 className="h-3 w-3" />
                    <span>{t.listenWordUs}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onPracticeWord(err.word)}
                    className="flex items-center gap-1 rounded-md bg-surface-container px-2 py-1 text-[10px] font-medium text-primary transition-colors hover:bg-primary/15"
                  >
                    <span>{t.practiceWord}</span>
                    <ArrowUpRight className="h-3 w-3" />
                  </button>

                  <button
                    type="button"
                    disabled={isResolving}
                    onClick={() => onResolveError(err.id)}
                    title={t.resolveHotspotHint}
                    className="flex items-center gap-1 rounded-md bg-surface-container px-2 py-1 text-[10px] font-medium text-secondary transition-colors hover:bg-secondary/15 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Check className="h-3 w-3" />
                    <span>{t.resolveHotspot}</span>
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
