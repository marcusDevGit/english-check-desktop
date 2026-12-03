import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  createInitialUpdateStatus,
  formatUpdaterErrorMessage,
  isNewerSemverVersion,
  normalizeReleaseNotes
} from '../src/main/services/updater-logic.ts'

describe('Auto-Updater Logic Helpers', () => {
  it('sets unsupported-dev in unpackaged runs and idle in packaged builds', () => {
    const devStatus = createInitialUpdateStatus('1.2.0', false)
    assert.equal(devStatus.state, 'unsupported-dev')
    assert.equal(devStatus.currentVersion, '1.2.0')
    assert.equal(devStatus.availableVersion, null)

    const prodStatus = createInitialUpdateStatus('1.2.0', true)
    assert.equal(prodStatus.state, 'idle')
    assert.equal(prodStatus.currentVersion, '1.2.0')
  })

  it('normalizes HTML string release notes and structured release note arrays', () => {
    const htmlNotes = '<p>Bugfix UK audio</p><p>Added FSRS scheduler</p>'
    assert.equal(
      normalizeReleaseNotes(htmlNotes),
      'Bugfix UK audio\nAdded FSRS scheduler'
    )

    const structuredNotes = [
      { version: '1.2.0', note: '<b>New:</b> Offline neural audio' },
      { version: '1.1.0', note: '   ' }
    ]
    assert.equal(
      normalizeReleaseNotes(structuredNotes),
      'v1.2.0: New: Offline neural audio'
    )

    assert.equal(normalizeReleaseNotes(null), null)
    assert.equal(normalizeReleaseNotes('   '), null)
  })

  it('formats concise single-line error messages without stack noise', () => {
    const err = new Error('HttpError: 404 Not Found\n    at someStackFrame:10')
    assert.equal(formatUpdaterErrorMessage(err), 'HttpError: 404 Not Found')
    assert.equal(formatUpdaterErrorMessage(undefined), 'Unknown update error')
  })

  it('compares semantic version tags accurately', () => {
    assert.equal(isNewerSemverVersion('v1.2.0', '1.1.0'), true)
    assert.equal(isNewerSemverVersion('2.0.0', '1.9.9'), true)
    assert.equal(isNewerSemverVersion('v1.1.0', '1.1.0'), false)
    assert.equal(isNewerSemverVersion('1.0.5', '1.1.0'), false)
    assert.equal(isNewerSemverVersion('invalid', '1.1.0'), false)
  })
})
