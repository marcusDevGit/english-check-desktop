import { ArrowRight, Sparkles } from 'lucide-react'
import type { RefObject } from 'react'
import type { PracticeItem } from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'
import { formatDueLabel } from './review-utils'

interface PracticeQueuePanelProps {
  queueSectionRef: RefObject<HTMLElement | null>
  displayedItems: PracticeItem[]
  aiCount: number
  onlyAiFilter: boolean
  onToggleOnlyAiFilter: () => void
  recentGeneratedIds: number[]
  onPracticeItem: (itemId: number) => void
  t: Translations['review']
}

export function PracticeQueuePanel({
  queueSectionRef,
  displayedItems,
  aiCount,
  onlyAiFilter,
  onToggleOnlyAiFilter,
  recentGeneratedIds,
  onPracticeItem,
  t
}: PracticeQueuePanelProps) {
  return (
    <section
      ref={queueSectionRef}
      className="flex min-h-0 flex-col gap-2.5 overflow-y-auto rounded-2xl border border-surface-container-high bg-surface-container-low p-3.5 shadow-xl lg:col-span-7"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xs font-semibold text-on-surface">{t.practiceQueue}</h2>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleOnlyAiFilter}
            className={
              onlyAiFilter
                ? 'flex items-center gap-1 rounded-lg bg-primary-container px-2 py-0.5 font-mono text-[10px] font-semibold text-on-primary-container'
                : 'flex items-center gap-1 rounded-lg bg-surface-container px-2 py-0.5 font-mono text-[10px] text-on-surface-variant hover:text-on-surface'
            }
          >
            <Sparkles className="h-2.5 w-2.5" />
            <span>
              {t.onlyAiFilter} ({aiCount})
            </span>
          </button>
          <span className="font-mono text-[10px] text-outline">{t.orderedByDue}</span>
        </div>
      </div>

      {displayedItems.length === 0 ? (
        <div className="flex flex-1 items-center justify-center rounded-xl border border-dashed border-surface-container-high bg-surface-container-lowest/50 p-5 text-center text-xs text-outline">
          {t.noAiDrillsHint}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {displayedItems.map((item) => {
            const due = formatDueLabel(item.nextReviewAt, t)
            const isJustCreated = recentGeneratedIds.includes(item.id)
            const isAiCustom = item.trackId === null

            return (
              <div
                key={item.id}
                className={`flex flex-col justify-between gap-2 rounded-xl border bg-surface-container-lowest p-3 sm:flex-row sm:items-center ${
                  isJustCreated
                    ? 'border-primary/60 ring-1 ring-primary/25'
                    : 'border-surface-container-high'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {isJustCreated && (
                      <span className="inline-flex items-center gap-1 rounded bg-primary-container px-1.5 py-0.5 font-mono text-[9px] font-semibold text-on-primary-container">
                        <Sparkles className="h-2.5 w-2.5" />
                        {t.newAiBadge}
                      </span>
                    )}
                    {!isJustCreated && isAiCustom && (
                      <span className="inline-flex items-center gap-1 rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-primary">
                        <Sparkles className="h-2.5 w-2.5" />
                        {t.aiCustomBadge}
                      </span>
                    )}
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                        due.isDue
                          ? 'bg-tertiary-container/25 text-tertiary'
                          : 'bg-surface-container text-outline'
                      }`}
                    >
                      {due.label}
                    </span>
                    <span className="rounded bg-surface-container px-1.5 py-0.5 font-mono text-[9px] text-primary">
                      {item.category}
                    </span>
                    {item.fsrsReps > 0 && (
                      <span
                        title={`${t.fsrsStability}: ${item.fsrsStability.toFixed(1)}${t.fsrsDaysSuffix}`}
                        className="rounded bg-secondary-container/20 px-1.5 py-0.5 font-mono text-[9px] text-secondary"
                      >
                        {t.fsrsStates[item.fsrsState]} • {item.fsrsStability.toFixed(1)}
                        {t.fsrsDaysSuffix}
                      </span>
                    )}
                    <span className="font-mono text-[10px] text-outline">
                      {t.attempts}: {item.attemptsCount} • {t.last}:{' '}
                      {item.lastScore !== null ? `${item.lastScore}%` : '—'}
                    </span>
                  </div>

                  <p className="mt-1.5 text-xs font-medium text-on-surface">
                    “{item.sentence}”
                  </p>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-outline">
                    {item.ipa}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={`${t.practiceInLab}: ${item.sentence}`}
                  onClick={() => onPracticeItem(item.id)}
                  className="flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-primary-container px-3 py-1.5 text-[11px] font-semibold text-on-primary-container transition-all hover:brightness-110"
                >
                  <span>{t.practiceInLab}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )
          })}
        </div>
      )}
    </section>
  )
}
