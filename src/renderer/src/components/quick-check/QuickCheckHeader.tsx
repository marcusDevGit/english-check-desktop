import { X } from 'lucide-react'
import type { Accent } from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'

export type QuickMode = 'pronunciation' | 'grammar'

interface QuickCheckHeaderProps {
  mode: QuickMode
  accent: Accent
  onSelectMode: (mode: QuickMode) => void
  onToggleAccent: () => void
  onClose: () => void
  t: Translations['quickCheck']
}

export function QuickCheckHeader({
  mode,
  accent,
  onSelectMode,
  onToggleAccent,
  onClose,
  t
}: QuickCheckHeaderProps) {
  return (
    <header className="app-drag flex items-center justify-between gap-2">
      <div className="app-no-drag flex items-center gap-1 rounded-lg bg-surface-container-lowest p-0.5">
        <button
          type="button"
          onClick={() => onSelectMode('pronunciation')}
          className={
            mode === 'pronunciation'
              ? 'rounded-md bg-primary-container px-2.5 py-1 text-[11px] font-semibold text-on-primary-container'
              : 'rounded-md px-2.5 py-1 text-[11px] text-on-surface-variant hover:text-on-surface'
          }
        >
          {t.quickPronunciation}
        </button>
        <button
          type="button"
          onClick={() => onSelectMode('grammar')}
          className={
            mode === 'grammar'
              ? 'rounded-md bg-primary-container px-2.5 py-1 text-[11px] font-semibold text-on-primary-container'
              : 'rounded-md px-2.5 py-1 text-[11px] text-on-surface-variant hover:text-on-surface'
          }
        >
          {t.quickGrammar}
        </button>
      </div>

      <div className="app-no-drag flex items-center gap-1.5">
        {mode === 'pronunciation' && (
          <button
            type="button"
            onClick={onToggleAccent}
            className="rounded bg-surface-container px-2 py-0.5 font-mono text-[10px] font-semibold text-primary hover:bg-surface-container-high"
            title={t.toggleAccent}
          >
            {accent}
          </button>
        )}
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1 rounded-md bg-surface-container px-1.5 py-0.5 text-[10px] text-outline hover:bg-surface-container-high hover:text-on-surface"
          title={t.closeEsc}
        >
          <kbd className="font-mono text-[9px]">Esc</kbd>
          <X className="h-3 w-3" />
        </button>
      </div>
    </header>
  )
}
