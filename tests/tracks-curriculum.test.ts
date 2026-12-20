import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { describe, it } from 'node:test'
import { CurriculumSeedSchema } from '../src/shared/tracks-contracts.ts'

describe('Offline CEFR Curriculum Seed', () => {
  it('validates all tracks, cheat sheets, and 5-step lesson sequences against Zod', () => {
    const seedPath = path.join(
      process.cwd(),
      'src',
      'main',
      'database',
      'data',
      'curriculum-seed.json'
    )
    const raw = JSON.parse(fs.readFileSync(seedPath, 'utf-8')) as unknown
    const tracks = CurriculumSeedSchema.parse(raw)

    assert.equal(tracks.length, 7)

    const foundationsTrack = tracks.find((t) => t.slug === 'listening-foundations-a1')
    assert.ok(foundationsTrack, 'Listening Foundations (A1) track should exist in seed')
    assert.equal(foundationsTrack.level, 'A1')
    assert.equal(foundationsTrack.lessons.length, 3)

    const trackSlugs = new Set<string>()
    for (const track of tracks) {
      assert.equal(trackSlugs.has(track.slug), false, `Duplicate track slug: ${track.slug}`)
      trackSlugs.add(track.slug)
      assert.ok(track.lessons.length >= 1)

      for (const lesson of track.lessons) {
        assert.ok(lesson.cheatSheet.length >= 3 && lesson.cheatSheet.length <= 5)
        assert.equal(lesson.activities.length, 5)

        const sorted = [...lesson.activities].sort((a, b) => a.stepOrder - b.stepOrder)
        assert.equal(sorted[0]?.stepOrder, 1)
        assert.equal(sorted[0]?.payload.type, 'shadowing')

        assert.equal(sorted[1]?.stepOrder, 2)
        if (track.slug === 'listening-foundations-a1') {
          assert.equal(sorted[1]?.payload.type, 'listening_comprehension')
          if (sorted[1]?.payload.type === 'listening_comprehension') {
            for (const q of sorted[1].payload.questions) {
              assert.ok(q.correctIndex < q.options.length)
            }
          }
        } else {
          assert.ok(
            sorted[1]?.payload.type === 'listening_repeat' ||
              sorted[1]?.payload.type === 'listening_comprehension'
          )
        }

        assert.equal(sorted[2]?.stepOrder, 3)
        assert.equal(sorted[2]?.payload.type, 'open_qa')
        assert.equal(sorted[3]?.stepOrder, 4)
        assert.equal(sorted[3]?.payload.type, 'micro_writing')
        assert.equal(sorted[4]?.stepOrder, 5)
        assert.equal(sorted[4]?.payload.type, 'roleplay')
      }
    }
  })
})
