import { Eye, EyeOff, Volume2 } from 'lucide-react'
import type { PracticeItem } from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'

interface SentenceMetaHeaderProps {
  item: PracticeItem | null
  isSentenceHidden: boolean
  onToggleHideSentence: () => void
  t: Translations['lab']
  tTracks: Translations['tracks']
}

export function SentenceMetaHeader({
  item,
  isSentenceHidden,
  onToggleHideSentence,
  t,
  tTracks
}: SentenceMetaHeaderProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <div className="flex items-center gap-2">
        <span className="flex h-4 w-4 items-center justify-center rounded bg-primary-container text-on-primary-container">
          <Volume2 className="h-2.5 w-2.5" />
        </span>
        <span className="font-mono text-[10px] font-semibold tracking-wider text-primary uppercase">
          {item && item.id <= 0 ? t.freePhraseBadge : `Drill #${item?.id ?? '—'}`}
        </span>
        {item && (
          <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-primary">
            {tTracks.activityTypes[item.activityType]}
          </span>
        )}
        <span className="text-outline">•</span>
        <span className="font-medium tracking-wide text-on-surface-variant">
          {item?.category ?? '...'}
        </span>
      </div>

      <div className="flex items-center gap-2 font-mono text-[10px] text-outline">
        {item && (
          <button
            type="button"
            onClick={onToggleHideSentence}
            className="flex items-center gap-1 rounded bg-surface-container px-2 py-0.5 text-on-surface-variant transition-colors hover:bg-surface-container-high hover:text-on-surface"
          >
            {isSentenceHidden ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            <span>{isSentenceHidden ? t.revealText : t.hideText}</span>
          </button>
        )}
        <span className="rounded bg-surface-container px-2 py-0.5">
          {t.attempts}: {item?.attemptsCount ?? 0}
        </span>
        <span className="rounded bg-surface-container px-2 py-0.5">
          {t.last}:{' '}
          {item?.lastScore !== null && item?.lastScore !== undefined
            ? `${item.lastScore}%`
            : '—'}
        </span>
      </div>
    </div>
  )
}
