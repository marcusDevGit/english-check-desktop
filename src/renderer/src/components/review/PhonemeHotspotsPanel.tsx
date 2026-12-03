import { AlertCircle } from 'lucide-react'
import type { PhonemeError } from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'

interface PhonemeHotspotsPanelProps {
  errors: PhonemeError[]
  t: Translations['review']
}

export function PhonemeHotspotsPanel({ errors, t }: PhonemeHotspotsPanelProps) {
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
          {errors.map((err) => (
            <div
              key={err.id}
              className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-on-surface">
                    {err.word}
                  </span>
                  <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] text-primary">
                    {err.expectedSound}
                  </span>
                </div>
                <span className="rounded-full bg-error-container/30 px-2 py-0.5 font-mono text-[10px] font-semibold text-error">
                  {err.occurrences}x
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-on-surface-variant">
                {err.userIssue}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
