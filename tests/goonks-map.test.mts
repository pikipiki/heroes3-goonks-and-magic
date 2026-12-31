import { required } from '../src/browser/required-value.mts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { requireFixture } from './quality/node-fixture.mts'
import type { NodeFixtureJson } from './quality/node-fixture.types.mts'

declare const JSON: NodeFixtureJson

const { header, objects, terrain } = requireFixture(
  JSON.parse(
    execFileSync(
      'python3',
      [
        '-c',
        `import json,zipfile
with zipfile.ZipFile('maps/001-Goonks.vmap') as z:print(json.dumps(dict(header=json.loads(z.read('header.json')),objects=json.loads(z.read('objects.json')),terrain=json.loads(z.read('surface_terrain.json')))))`,
      ],
      { maxBuffer: 8 * 1024 * 1024 },
    ),
  ),
  'goonksMap',
)

test('Goonks is a real XL duel with exactly one human and one AI and selectable factions', () => {
  assert.equal(header.name, 'Goonks')
  assert.equal(header.difficulty, 'NORMAL')
  assert.deepEqual(header.mapLevels.surface, {
    width: 144,
    height: 144,
    index: 0,
    layer: 'core:surface',
  })
  assert.deepEqual(
    Object.values(header.players).map((p) => p.canPlay),
    ['PlayerOnly', 'AIOnly'],
  )

  for (const p of Object.values(header.players)) {
    assert(p.mainTown.generateHero)
    assert(p.allowedFactions.anyOf.includes('goonk:goonk'))
    assert(p.allowedFactions.anyOf.includes('core:castle'))
  }

  assert.equal(terrain.length, 144)
  assert(terrain.every((row) => row.length === 144))
})
test('Both kingdoms receive identical mines, resources and paired guards', () => {
  const totals = (side: boolean) =>
    objects
      .filter((o) => o.x < 72 === side)
      .filter((o) =>
        ['core:mine', 'core:resource', 'core:monster'].includes(o.type),
      )
      .map((o) => [o.type, o.subtype, o.options.amount || 0].join(':'))
      .sort()

  assert.deepEqual(totals(true), totals(false))
  assert.equal(objects.filter((o) => o.type === 'core:mine').length, 14)
  assert.equal(objects.filter((o) => o.type === 'core:randomTown').length, 8)
})
test('Towns, mines and treasure have a connected approach from the human starting kingdom', () => {
  const blocks = new Set(),
    goals: [number, number][] = []

  for (const o of objects) {
    const mask = o.template.mask

    for (let iy = 0; iy < mask.length; iy++)
      for (let ix = 0; ix < required(mask[iy], 'mask row').length; ix++) {
        const char = required(mask[iy], 'mask row')[ix],
          x = o.x - (required(mask[iy], 'mask row').length - 1 - ix),
          y = o.y - (mask.length - 1 - iy)

        if (char === 'A' || char === 'B') blocks.add(x + ',' + y)

        if (
          char === 'A' &&
          ['core:randomTown', 'core:mine', 'core:resource'].includes(o.type)
        )
          goals.push([x, y])
      }
  }

  const start: [number, number] = [17, 19],
    seen = new Set([start.join(',')]),
    queue = [start]

  for (let i = 0; i < queue.length; i++) {
    const [x, y] = required(queue[i], 'queue entry')

    for (let dx = -1; dx <= 1; dx++)
      for (let dy = -1; dy <= 1; dy++) {
        const a = x + dx,
          b = y + dy,
          k = a + ',' + b

        if (
          a < 0 ||
          b < 0 ||
          a >= 144 ||
          b >= 144 ||
          seen.has(k) ||
          blocks.has(k)
        )
          continue

        seen.add(k)
        queue.push([a, b])
      }
  }

  assert(seen.size > 15000)

  for (const [x, y] of goals)
    assert(
      [-1, 0, 1].some((dx) =>
        [-1, 0, 1].some((dy) => seen.has(x + dx + ',' + (y + dy))),
      ),
      `Objective ${x},${y} needs an accessible approach`,
    )
})
