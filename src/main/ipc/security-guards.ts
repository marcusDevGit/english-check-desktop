import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ALLOWED_EXTERNAL_PROTOCOLS = new Set(['https:', 'mailto:'])

export interface IpcSenderValidationInput {
  isMainFrame: boolean
  frameUrl: string
  isPackaged: boolean
  devRendererUrl?: string
  expectedRendererFilePath: string
  platform?: NodeJS.Platform
}

/**
 * Validates URLs before passing them to Electron's `shell.openExternal`.
 * Blocks unsafe OS/browser schemes such as `file:`, `javascript:`, `cmd:`, etc.
 */
export function isAllowedExternalUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl)
    if (!ALLOWED_EXTERNAL_PROTOCOLS.has(parsed.protocol)) {
      return false
    }
    if (parsed.protocol === 'https:' && parsed.hostname.trim().length === 0) {
      return false
    }
    return true
  } catch {
    return false
  }
}

function normalizePathForCompare(
  filePath: string,
  platform: NodeJS.Platform
): string {
  const normalized = resolve(filePath).replace(/\\/g, '/')
  return platform === 'win32' ? normalized.toLowerCase() : normalized
}

/**
 * Verifies that an IPC call originates from the app's own main frame
 * (either the dev renderer origin or the bundled `renderer/index.html` file).
 */
export function isAuthorizedIpcSender(input: IpcSenderValidationInput): boolean {
  if (!input.isMainFrame || !input.frameUrl) {
    return false
  }

  let parsed: URL
  try {
    parsed = new URL(input.frameUrl)
  } catch {
    return false
  }

  if (!input.isPackaged && input.devRendererUrl) {
    try {
      const expectedDevOrigin = new URL(input.devRendererUrl).origin
      if (parsed.origin === expectedDevOrigin) {
        return true
      }
    } catch {
      // Ignore malformed dev URL and fall through to file check
    }
  }

  if (parsed.protocol === 'file:') {
    try {
      const cleanUrl = new URL(parsed.href)
      cleanUrl.hash = ''
      cleanUrl.search = ''
      const platform = input.platform ?? process.platform
      const actualPath = normalizePathForCompare(fileURLToPath(cleanUrl), platform)
      const expectedPath = normalizePathForCompare(
        input.expectedRendererFilePath,
        platform
      )
      return actualPath === expectedPath
    } catch {
      return false
    }
  }

  return false
}
