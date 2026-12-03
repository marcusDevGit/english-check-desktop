import { app, BrowserWindow, net, shell } from 'electron'
import { autoUpdater } from 'electron-updater'
import { IPC_CHANNELS } from '../../shared/ipc-channels'
import type { UpdateStatus } from '../../shared/ipc-contracts'
import {
  createInitialUpdateStatus,
  formatUpdaterErrorMessage,
  isNewerSemverVersion,
  normalizeReleaseNotes
} from './updater-logic'

const GITHUB_LATEST_RELEASE_API =
  'https://api.github.com/repos/marcusDevGit/english-check-desktop/releases/latest'
const GITHUB_RELEASES_PAGE =
  'https://github.com/marcusDevGit/english-check-desktop/releases'

let updateStatus: UpdateStatus = createInitialUpdateStatus('0.0.0', false)
let initialized = false
let isSilentCheck = false
let startupTimer: NodeJS.Timeout | null = null
let onPrepareQuitForUpdate: (() => void) | null = null

function broadcastUpdateStatus(next: UpdateStatus): UpdateStatus {
  updateStatus = next
  const snapshot = getAppUpdateStatus()

  for (const win of BrowserWindow.getAllWindows()) {
    if (!win.isDestroyed()) {
      win.webContents.send(IPC_CHANNELS.UPDATE_STATUS_CHANGED, snapshot)
    }
  }

  return snapshot
}

async function checkDevGitHubRelease(): Promise<UpdateStatus> {
  const currentVersion = app.getVersion()
  broadcastUpdateStatus({
    ...updateStatus,
    currentVersion,
    state: 'checking',
    errorMessage: null,
    downloadPercent: null
  })

  try {
    const response = await net.fetch(GITHUB_LATEST_RELEASE_API, {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'english-checks-desktop'
      },
      signal: AbortSignal.timeout(10_000)
    })

    if (response.status === 404) {
      return broadcastUpdateStatus({
        ...updateStatus,
        currentVersion,
        state: 'not-available',
        availableVersion: null,
        releaseNotes: null,
        downloadPercent: null,
        errorMessage: null,
        checkedAt: new Date().toISOString()
      })
    }

    if (!response.ok) {
      throw new Error(`GitHub API HTTP ${response.status}`)
    }

    const payload = (await response.json()) as {
      tag_name?: unknown
      body?: unknown
    }
    const rawTag = typeof payload.tag_name === 'string' ? payload.tag_name.trim() : ''
    const normalizedVersion = rawTag.replace(/^v/i, '')

    if (normalizedVersion && isNewerSemverVersion(normalizedVersion, currentVersion)) {
      return broadcastUpdateStatus({
        ...updateStatus,
        currentVersion,
        state: 'available',
        availableVersion: normalizedVersion,
        releaseNotes: normalizeReleaseNotes(payload.body),
        downloadPercent: null,
        errorMessage: null,
        checkedAt: new Date().toISOString()
      })
    }

    return broadcastUpdateStatus({
      ...updateStatus,
      currentVersion,
      state: 'not-available',
      availableVersion: null,
      releaseNotes: null,
      downloadPercent: null,
      errorMessage: null,
      checkedAt: new Date().toISOString()
    })
  } catch (error) {
    return broadcastUpdateStatus({
      ...updateStatus,
      currentVersion,
      state: 'error',
      downloadPercent: null,
      errorMessage: formatUpdaterErrorMessage(error),
      checkedAt: new Date().toISOString()
    })
  }
}

export function getAppUpdateStatus(): UpdateStatus {
  return { ...updateStatus }
}

export function initAutoUpdater(options: { prepareQuitForUpdate: () => void }): void {
  onPrepareQuitForUpdate = options.prepareQuitForUpdate
  updateStatus = createInitialUpdateStatus(app.getVersion(), app.isPackaged)

  if (!app.isPackaged || initialized) {
    return
  }

  initialized = true
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true
  autoUpdater.allowPrerelease = false

  autoUpdater.on('checking-for-update', () => {
    broadcastUpdateStatus({
      ...updateStatus,
      state: 'checking',
      errorMessage: null,
      downloadPercent: null
    })
  })

  autoUpdater.on('update-available', (info) => {
    isSilentCheck = false
    broadcastUpdateStatus({
      ...updateStatus,
      state: 'available',
      availableVersion: info.version,
      releaseNotes: normalizeReleaseNotes(info.releaseNotes),
      downloadPercent: null,
      errorMessage: null,
      checkedAt: new Date().toISOString()
    })
  })

  autoUpdater.on('update-not-available', () => {
    isSilentCheck = false
    broadcastUpdateStatus({
      ...updateStatus,
      state: 'not-available',
      availableVersion: null,
      releaseNotes: null,
      downloadPercent: null,
      errorMessage: null,
      checkedAt: new Date().toISOString()
    })
  })

  autoUpdater.on('download-progress', (progress) => {
    const percent = Math.max(0, Math.min(100, Math.round(progress.percent)))
    broadcastUpdateStatus({
      ...updateStatus,
      state: 'downloading',
      downloadPercent: percent,
      errorMessage: null
    })
  })

  autoUpdater.on('update-downloaded', (event) => {
    isSilentCheck = false
    broadcastUpdateStatus({
      ...updateStatus,
      state: 'downloaded',
      availableVersion: event.version,
      releaseNotes: normalizeReleaseNotes(event.releaseNotes) ?? updateStatus.releaseNotes,
      downloadPercent: 100,
      errorMessage: null,
      checkedAt: new Date().toISOString()
    })
  })

  autoUpdater.on('error', (error) => {
    if (isSilentCheck) {
      isSilentCheck = false
      broadcastUpdateStatus({
        ...updateStatus,
        state: 'idle',
        downloadPercent: null,
        errorMessage: null
      })
      return
    }

    broadcastUpdateStatus({
      ...updateStatus,
      state: 'error',
      downloadPercent: null,
      errorMessage: formatUpdaterErrorMessage(error),
      checkedAt: new Date().toISOString()
    })
  })

  startupTimer = setTimeout(() => {
    startupTimer = null
    void checkForAppUpdates({ silent: true })
  }, 5000)
}

export async function checkForAppUpdates(options?: {
  silent?: boolean
}): Promise<UpdateStatus> {
  if (updateStatus.state === 'checking' || updateStatus.state === 'downloading') {
    return getAppUpdateStatus()
  }

  if (!app.isPackaged) {
    if (options?.silent) {
      return getAppUpdateStatus()
    }
    return checkDevGitHubRelease()
  }

  isSilentCheck = options?.silent ?? false

  try {
    await autoUpdater.checkForUpdates()
  } catch (error) {
    if (isSilentCheck) {
      isSilentCheck = false
      return broadcastUpdateStatus({
        ...updateStatus,
        state: 'idle',
        downloadPercent: null,
        errorMessage: null
      })
    }

    return broadcastUpdateStatus({
      ...updateStatus,
      state: 'error',
      downloadPercent: null,
      errorMessage: formatUpdaterErrorMessage(error),
      checkedAt: new Date().toISOString()
    })
  }

  return getAppUpdateStatus()
}

export async function downloadAppUpdate(): Promise<UpdateStatus> {
  if (!app.isPackaged) {
    void shell.openExternal(GITHUB_RELEASES_PAGE)
    return broadcastUpdateStatus({
      ...updateStatus,
      state: 'unsupported-dev',
      downloadPercent: null,
      errorMessage: null
    })
  }

  if (
    updateStatus.state !== 'available' &&
    !(updateStatus.state === 'error' && updateStatus.availableVersion)
  ) {
    return getAppUpdateStatus()
  }

  isSilentCheck = false
  broadcastUpdateStatus({
    ...updateStatus,
    state: 'downloading',
    downloadPercent: 0,
    errorMessage: null
  })

  try {
    await autoUpdater.downloadUpdate()
  } catch (error) {
    return broadcastUpdateStatus({
      ...updateStatus,
      state: 'error',
      downloadPercent: null,
      errorMessage: formatUpdaterErrorMessage(error)
    })
  }

  return getAppUpdateStatus()
}

export function installAppUpdateAndRestart(): void {
  if (!app.isPackaged || updateStatus.state !== 'downloaded') {
    return
  }

  onPrepareQuitForUpdate?.()
  autoUpdater.quitAndInstall(false, true)
}

export function cleanupAutoUpdater(): void {
  if (startupTimer !== null) {
    clearTimeout(startupTimer)
    startupTimer = null
  }
  autoUpdater.removeAllListeners()
  onPrepareQuitForUpdate = null
}
