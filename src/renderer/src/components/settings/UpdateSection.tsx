import { DownloadCloud, RefreshCw, Rocket } from 'lucide-react'
import { useEffect, useState } from 'react'
import type { UpdateStatus } from '../../../../shared/ipc-contracts'
import type { Translations } from '../../i18n/translations'

interface UpdateSectionProps {
  isOpen: boolean
  t: Translations['settings']
}

function formatCheckedAtTime(checkedAt: string | null): string | null {
  if (!checkedAt) return null
  const date = new Date(checkedAt)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export function UpdateSection({ isOpen, t }: UpdateSectionProps) {
  const [updateStatus, setUpdateStatus] = useState<UpdateStatus | null>(null)
  const [isTriggeringAction, setIsTriggeringAction] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  useEffect(() => {
    if (!isOpen) return
    let active = true
    setActionError(null)

    const api = window.englishChecks
    if (typeof api?.getUpdateStatus === 'function') {
      void api
        .getUpdateStatus()
        .then((res) => {
          if (!active) return
          if (res.ok) {
            setUpdateStatus(res.data)
          } else {
            setActionError(res.error)
          }
        })
        .catch(() => {
          if (active) {
            setActionError(t.updatePreloadOutdated)
          }
        })
    } else {
      setActionError(t.updatePreloadOutdated)
    }

    const unsubscribe =
      typeof api?.onUpdateStatusChanged === 'function'
        ? api.onUpdateStatusChanged((nextStatus) => {
            if (active) {
              setUpdateStatus(nextStatus)
            }
          })
        : () => {}

    return () => {
      active = false
      unsubscribe()
    }
  }, [isOpen, t.updatePreloadOutdated])

  const handleCheck = async (): Promise<void> => {
    if (isTriggeringAction) return
    setActionError(null)

    if (typeof window.englishChecks?.checkForUpdates !== 'function') {
      setActionError(t.updatePreloadOutdated)
      return
    }

    setIsTriggeringAction(true)
    try {
      const res = await window.englishChecks.checkForUpdates()
      if (res.ok) {
        setUpdateStatus(res.data)
      } else {
        setActionError(res.error)
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t.updatePreloadOutdated)
    } finally {
      setIsTriggeringAction(false)
    }
  }

  const handleDownload = async (): Promise<void> => {
    if (isTriggeringAction) return
    setActionError(null)

    if (typeof window.englishChecks?.downloadUpdate !== 'function') {
      setActionError(t.updatePreloadOutdated)
      return
    }

    setIsTriggeringAction(true)
    try {
      const res = await window.englishChecks.downloadUpdate()
      if (res.ok) {
        setUpdateStatus(res.data)
      } else {
        setActionError(res.error)
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t.updatePreloadOutdated)
    } finally {
      setIsTriggeringAction(false)
    }
  }

  const handleInstall = async (): Promise<void> => {
    if (isTriggeringAction) return
    setActionError(null)

    if (typeof window.englishChecks?.installUpdateAndRestart !== 'function') {
      setActionError(t.updatePreloadOutdated)
      return
    }

    setIsTriggeringAction(true)
    try {
      const res = await window.englishChecks.installUpdateAndRestart()
      if (!res.ok) {
        setActionError(res.error)
      }
    } catch (error) {
      setActionError(error instanceof Error ? error.message : t.updatePreloadOutdated)
    } finally {
      setIsTriggeringAction(false)
    }
  }

  const state = updateStatus?.state ?? 'idle'
  const isChecking = state === 'checking' || isTriggeringAction
  const isDownloading = state === 'downloading'
  const checkedTime = formatCheckedAtTime(updateStatus?.checkedAt ?? null)

  let statusDescription = t.updateIdleHint
  let statusTone = 'text-outline'

  if (actionError) {
    statusDescription = `${t.updateErrorPrefix} ${actionError}`
    statusTone = 'text-error'
  } else if (state === 'checking') {
    statusDescription = t.checkingUpdatesBtn
    statusTone = 'text-primary'
  } else if (state === 'unsupported-dev') {
    statusDescription = t.updateUnsupportedDev
  } else if (state === 'not-available') {
    statusDescription = t.updateUpToDate
    statusTone = 'text-secondary'
  } else if (state === 'available' && updateStatus?.availableVersion) {
    statusDescription = `${t.updateAvailablePrefix} v${updateStatus.availableVersion}`
    statusTone = 'text-primary font-medium'
  } else if (state === 'downloading') {
    const pct = updateStatus?.downloadPercent ?? 0
    statusDescription = `${t.updateDownloadingPrefix} (${pct}%)`
    statusTone = 'text-primary font-medium'
  } else if (state === 'downloaded' && updateStatus?.availableVersion) {
    statusDescription = `${t.updateDownloadedPrefix} v${updateStatus.availableVersion}`
    statusTone = 'text-secondary font-medium'
  } else if (state === 'error' && updateStatus?.errorMessage) {
    statusDescription = `${t.updateErrorPrefix} ${updateStatus.errorMessage}`
    statusTone = 'text-error'
  }

  return (
    <div className="rounded-xl border border-surface-container-high bg-surface-container-lowest p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 text-xs font-semibold text-on-surface">
          <Rocket className="h-3.5 w-3.5 text-primary" />
          {t.updatesTitle}
        </span>
        {updateStatus && (
          <span className="rounded-full bg-surface-container px-2 py-0.5 font-mono text-[10px] text-outline">
            {t.currentVersionLabel}: v{updateStatus.currentVersion}
          </span>
        )}
      </div>

      <p className="mt-1 text-[11px] text-outline">{t.updatesHelp}</p>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-[11px] ${statusTone}`}>{statusDescription}</p>
        {checkedTime && (
          <span className="font-mono text-[10px] text-outline/80">
            {t.updateLastCheckedPrefix} {checkedTime}
          </span>
        )}
      </div>

      {isDownloading && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface-container-high">
          <div
            className="h-full rounded-full bg-primary transition-all duration-200"
            style={{ width: `${updateStatus?.downloadPercent ?? 0}%` }}
          />
        </div>
      )}

      {updateStatus?.releaseNotes && (state === 'available' || state === 'downloaded') && (
        <p className="mt-2 max-h-20 overflow-y-auto rounded-lg bg-surface-container p-2 text-[10px] whitespace-pre-line text-on-surface-variant">
          {updateStatus.releaseNotes}
        </p>
      )}

      <div className="mt-2.5 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={isChecking || isDownloading}
          onClick={() => void handleCheck()}
          className="flex items-center gap-1.5 rounded-lg border border-surface-container-high bg-surface-container px-2.5 py-1.5 text-xs font-medium text-on-surface transition-colors hover:border-primary/50 hover:text-primary disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`} />
          <span>{isChecking ? t.checkingUpdatesBtn : t.checkUpdatesBtn}</span>
        </button>

        {state === 'available' && (
          <button
            type="button"
            disabled={isTriggeringAction}
            onClick={() => void handleDownload()}
            className="flex items-center gap-1.5 rounded-lg bg-primary-container px-2.5 py-1.5 text-xs font-semibold text-on-primary-container transition-all hover:brightness-110 disabled:opacity-50"
          >
            <DownloadCloud className="h-3.5 w-3.5" />
            <span>{t.downloadUpdateBtn}</span>
          </button>
        )}

        {state === 'downloaded' && (
          <button
            type="button"
            disabled={isTriggeringAction}
            onClick={() => void handleInstall()}
            className="flex items-center gap-1.5 rounded-lg bg-secondary-container px-2.5 py-1.5 text-xs font-semibold text-on-secondary-container transition-all hover:brightness-110 disabled:opacity-50"
          >
            <Rocket className="h-3.5 w-3.5" />
            <span>{t.installUpdateBtn}</span>
          </button>
        )}
      </div>
    </div>
  )
}
