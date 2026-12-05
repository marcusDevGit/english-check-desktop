import { app, ipcMain } from 'electron'
import { join } from 'node:path'
import type { z } from 'zod'
import type { IpcChannel, IpcResult } from '../../shared/ipc-contracts'
import { isAuthorizedIpcSender } from './security-guards'

/**
 * Registers an IPC invoke handler with sender origin checks, Zod payload validation,
 * and structured error wrapping.
 */
export function registerValidatedHandler<TInput, TOutput>(
  channel: IpcChannel,
  schema: z.ZodType<TInput> | null,
  handler: (input: TInput) => Promise<TOutput> | TOutput
): void {
  const expectedRendererFilePath = join(__dirname, '../renderer/index.html')

  ipcMain.handle(channel, async (event, rawPayload: unknown): Promise<IpcResult<TOutput>> => {
    try {
      const senderFrame = event.senderFrame
      const authorized = isAuthorizedIpcSender({
        isMainFrame: Boolean(senderFrame && senderFrame.parent === null),
        frameUrl: senderFrame?.url ?? '',
        isPackaged: app.isPackaged,
        devRendererUrl: process.env['ELECTRON_RENDERER_URL'],
        expectedRendererFilePath
      })

      if (!authorized) {
        return { ok: false, error: 'Unauthorized IPC sender.' }
      }

      const parsedInput = schema ? schema.parse(rawPayload) : (undefined as TInput)
      const data = await handler(parsedInput)
      return { ok: true, data }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Unexpected IPC handler error'
      return { ok: false, error: message }
    }
  })
}
