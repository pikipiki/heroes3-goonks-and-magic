import { requireFixture } from './quality/node-fixture.mts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'

const root = 'mod/goonk/',
  read = (p: string): unknown => JSON.parse(fs.readFileSync(root + p, 'utf8')),
  creatures = Object.fromEntries(
    Object.entries(
      requireFixture(read('Content/config/creatures.json'), 'goonkGraphics'),
    ).filter(([, c]) => c.graphics.animation.startsWith('goonk/')),
  )

test('Anatomy policy explicitly covers original, royal and final forms in every visual state', () => {
  const policy = requireFixture(read('anatomy.json'), 'anatomyPolicy')

  assert.equal(policy.maxArms, 2)
  assert.equal(policy.maxFeet, 2)
  assert.equal(policy.attachedNose, true)
  assert.match(policy.adibouNose, /mini carrot/)
  assert.deepEqual(policy.grades, ['base', 'royal', 'exalted', 'solar'])
  assert.equal(Object.keys(creatures).length, 24)

  for (const state of [
    'walk',
    'idle',
    'attack',
    'hit',
    'defend',
    'death',
    'map',
    'small icon',
    'large icon',
  ])
    assert(policy.states.includes(state))
})
test('All 24 active injury and death states use grade-owned whole bodies instead of legacy blended poses', () => {
  for (const [id, u] of Object.entries(creatures)) {
    const stem = u.graphics.animation.split('/').at(-1),
      anim = requireFixture(
        read('Content/Sprites/' + u.graphics.animation + '.json'),
        'animationFrames',
      ),
      allowed = new Set([
        'goonk/' + stem + '-v3-walk-0.png',
        'goonk/' + stem + '-hurt.png',
        'goonk/' + stem + '-fallen.png',
      ])

    if (stem === undefined) {
      throw new Error('Missing sprite name')
    }

    if (stem.startsWith('adibou'))
      for (const pose of ['stumble', 'collapse', 'v3-idle-0'])
        allowed.add('goonk/' + stem + '-' + pose + '.png')

    if (stem === 'fire-solar')
      for (const pose of ['ready', 'recover', 'stumble'])
        allowed.add('goonk/' + stem + '-' + pose + '.png')

    for (const group of [3, 4, 5, 6]) {
      const sequence = anim.sequences.find((s) => s.group === group)

      assert(sequence, id + ' missing state ' + group)

      for (const frame of sequence.frames) {
        assert(
          allowed.has(frame),
          id +
            ' state ' +
            group +
            ' references a blended or other-grade body: ' +
            frame,
        )
        assert(fs.existsSync(root + 'Content/Sprites/' + frame))
      }
    }

    for (const kind of ['hurt', 'fallen']) {
      const bytes: Buffer = fs.readFileSync(
        root + 'Content/Sprites/goonk/' + stem + '-' + kind + '.png',
      )

      assert.equal(bytes.readUInt32BE(16), 450)
      assert.equal(bytes.readUInt32BE(20), 400)
      assert.equal(bytes[25], 6, 'Whole-body poses preserve transparency')
    }
  }
})
test('Every original and upgraded form has its own clean map sprite and costume', () => {
  const maps = new Set()

  for (const u of Object.values(creatures)) {
    assert.equal(u.graphics.map, u.graphics.animation + '-map')
    maps.add(u.graphics.map)

    const map = requireFixture(
      read('Content/Sprites/' + u.graphics.map + '.json'),
      'animationFrames',
    )

    assert.deepEqual(map.sequences[0].frames, [
      u.graphics.animation + '-map.png',
    ])
    assert(
      fs.existsSync(root + 'Content/Sprites/' + map.sequences[0].frames[0]),
    )
  }

  assert.equal(maps.size, 24)
})
