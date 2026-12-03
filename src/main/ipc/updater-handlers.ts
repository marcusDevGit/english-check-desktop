import { IPC_CHANNELS } from '../../shared/ipc-channels'
import {
  checkForAppUpdates,
  downloadAppUpdate,
  getAppUpdateStatus,
  installAppUpdateAndRestart
} from '../services/updater'
import { registerValidatedHandler } from './safe-handle'

export function registerUpdaterHandlers(): void {
  registerValidatedHandler(IPC_CHANNELS.UPDATE_GET_STATUS, null, () =>
    getAppUpdateStatus()
  )

  registerValidatedHandler(IPC_CHANNELS.UPDATE_CHECK, null, () =>
    checkForAppUpdates({ silent: false })
  )

  registerValidatedHandler(IPC_CHANNELS.UPDATE_DOWNLOAD, null, () =>
    downloadAppUpdate()
  )

  registerValidatedHandler(IPC_CHANNELS.UPDATE_INSTALL, null, () => {
    installAppUpdateAndRestart()
  })
}
