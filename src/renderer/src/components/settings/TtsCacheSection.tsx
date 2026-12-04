import { Trash2, Volume2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { TtsCacheStats } from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'

interface TtsCacheSectionProps {
  isOpen: boolean
  t: Translations['settings']
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  return `${(kb / 1024).toFixed(2)} MB`
}

export function TtsCacheSection({ isOpen, t }: TtsCacheSectionProps) {
  const [stats, setStats] = useState<TtsCacheStats | null>(null)
  const [isClearing, setIsClearing] = useState(false)
  const [clearedNotice, setClearedNotice] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    let active = true
    setClearedNotice(null)

    const api = window.englishChecks
    if (typeof api?.getTtsCacheStats === 'function') {
      void api.getTtsCacheStats().then((res) => {
        if (active && res.ok) {
          setStats(res.data)
        }
      })
    }

    return () => {
      active = false
    }
  }, [isOpen])

  const handleClear = async (): Promise<void> => {
    if (isClearing || typeof window.englishChecks?.clearTtsCache !== 'function') return
    setIsClearing(true)
    setClearedNotice(null)
    try {
      const res = await window.englishChecks.clearTtsCache()
      if (res.ok) {
        setStats(res.data)
        setClearedNotice(t.ttsCacheCleared)
      }
    } finally {
      setIsClearing(false)
    }
  }

  return (
    <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
          <Volume2 className="h-3.5 w-3.5 text-primary" />
          {t.ttsCacheTitle}
        </span>
        {stats && (
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono text-[10px] text-outline">
            {stats.clipCount} {t.ttsCacheClipsUnit} • {formatBytes(stats.totalBytes)}
          </span>
        )}
      </div>

      <p className="mt-1 text-[11px] text-outline">{t.ttsCacheHelp}</p>

      {clearedNotice && (
        <p className="mt-1.5 text-[11px] text-secondary">{clearedNotice}</p>
      )}

      <div className="mt-2.5 flex items-center">
        <button
          type="button"
          disabled={isClearing || !stats || stats.clipCount === 0}
          onClick={() => void handleClear()}
          className="flex items-center gap-1.5 rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1.5 text-xs font-medium text-on-surface transition-colors hover:border-error/40 hover:text-error disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span>{isClearing ? t.ttsCacheClearing : t.clearTtsCacheBtn}</span>
        </button>
      </div>
    </div>
  )
}
