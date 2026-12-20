import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { getStudyGuideCopy } from '../src/renderer/src/data/study-guide-content.ts'

describe('Interactive Study Guide Content', () => {
  it('provides complete PT-BR and EN interactive study guides covering all 8 views', () => {
    for (const lang of ['pt-BR', 'en'] as const) {
      const guide = getStudyGuideCopy(lang)
      assert.equal(guide.modules.length, 8)
      assert.ok(guide.dailyRoutine.length >= 5)
      assert.ok(guide.shortcuts.length >= 6)
      for (const mod of guide.modules) {
        assert.ok(mod.steps.length >= 3)
        assert.ok(mod.proTip.trim().length > 10)
      }
    }
  })
})
