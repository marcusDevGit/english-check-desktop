import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { pathToFileURL } from 'node:url'
import {
  isAllowedExternalUrl,
  isAuthorizedIpcSender
} from '../src/main/ipc/security-guards.ts'

describe('Electron Security & IPC Sender Guards', () => {
  it('allows only https and mailto external URLs and rejects unsafe schemes', () => {
    assert.equal(isAllowedExternalUrl('https://github.com/marcusDevGit/english-check-desktop'), true)
    assert.equal(isAllowedExternalUrl('mailto:support@example.com'), true)

    assert.equal(isAllowedExternalUrl('http://example.com'), false)
    assert.equal(isAllowedExternalUrl('file:///C:/Windows/System32/calc.exe'), false)
    assert.equal(isAllowedExternalUrl('javascript:alert(1)'), false)
    assert.equal(isAllowedExternalUrl('ms-msdt:/id%20PCWDiagnostic'), false)
    assert.equal(isAllowedExternalUrl('not-a-valid-url'), false)
  })

  it('authorizes dev renderer origin and packaged file:// mainFrame including #/quick-check', () => {
    const expectedFilePath = 'F:\\Projetos\\English Checks\\out\\renderer\\index.html'
    const fileUrl = pathToFileURL(expectedFilePath).href

    // Dev server main frame (root and Quick Check hash)
    assert.equal(
      isAuthorizedIpcSender({
        isMainFrame: true,
        frameUrl: 'http://localhost:5173/',
        isPackaged: false,
        devRendererUrl: 'http://localhost:5173',
        expectedRendererFilePath: expectedFilePath,
        platform: 'win32'
      }),
      true
    )
    assert.equal(
      isAuthorizedIpcSender({
        isMainFrame: true,
        frameUrl: 'http://localhost:5173/#/quick-check',
        isPackaged: false,
        devRendererUrl: 'http://localhost:5173',
        expectedRendererFilePath: expectedFilePath,
        platform: 'win32'
      }),
      true
    )

    // Packaged file:// main frame (with hash and different drive letter case on Windows)
    assert.equal(
      isAuthorizedIpcSender({
        isMainFrame: true,
        frameUrl: `${fileUrl}#/quick-check`,
        isPackaged: true,
        expectedRendererFilePath: expectedFilePath.toLowerCase(),
        platform: 'win32'
      }),
      true
    )
  })

  it('rejects non-main frames, untrusted origins, and unrelated file:// paths', () => {
    const expectedFilePath = 'F:\\Projetos\\English Checks\\out\\renderer\\index.html'

    // Subframe / iframe attempt
    assert.equal(
      isAuthorizedIpcSender({
        isMainFrame: false,
        frameUrl: 'http://localhost:5173/',
        isPackaged: false,
        devRendererUrl: 'http://localhost:5173',
        expectedRendererFilePath: expectedFilePath,
        platform: 'win32'
      }),
      false
    )

    // Dev origin must not be accepted in packaged builds
    assert.equal(
      isAuthorizedIpcSender({
        isMainFrame: true,
        frameUrl: 'http://localhost:5173/',
        isPackaged: true,
        devRendererUrl: 'http://localhost:5173',
        expectedRendererFilePath: expectedFilePath,
        platform: 'win32'
      }),
      false
    )

    // Untrusted remote URL
    assert.equal(
      isAuthorizedIpcSender({
        isMainFrame: true,
        frameUrl: 'https://evil.example.com/',
        isPackaged: false,
        devRendererUrl: 'http://localhost:5173',
        expectedRendererFilePath: expectedFilePath,
        platform: 'win32'
      }),
      false
    )

    // Different local HTML file
    assert.equal(
      isAuthorizedIpcSender({
        isMainFrame: true,
        frameUrl: pathToFileURL('C:\\Temp\\evil.html').href,
        isPackaged: true,
        expectedRendererFilePath: expectedFilePath,
        platform: 'win32'
      }),
      false
    )
  })
})
