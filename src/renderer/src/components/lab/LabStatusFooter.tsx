import type { Translations } from '../../i18n/translations'

interface LabStatusFooterProps {
  drillsCount: number
  t: Translations['lab']
}

export function LabStatusFooter({ drillsCount, t }: LabStatusFooterProps) {
  return (
    <footer className="relative z-10 flex w-full items-center justify-between rounded-xl border border-surface-container-high bg-surface-container-lowest px-3 py-1.5 text-[11px] text-outline shadow-md">
      <div className="flex items-center gap-2">
        <span className="h-1.5 w-1.5 rounded-full bg-secondary" />
        <span className="font-medium text-on-surface">
          {t.drillsLoaded} ({drillsCount})
        </span>
      </div>
      <div className="flex items-center gap-2 font-mono text-[10px]">
        <span>{t.shortcutRecord}</span>
        <span>•</span>
        <span>{t.shortcutRetry}</span>
        <span>•</span>
        <span>{t.shortcutShuffle}</span>
      </div>
    </footer>
  )
}
