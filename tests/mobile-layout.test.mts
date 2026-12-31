import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  fitRegion,
  scenePoint,
  affordable,
  buildReason,
} from '../web/mobile-layout.mjs'
for (const [width, height] of [
  [390, 650],
  [750, 280],
  [360, 520],
  [1024, 620],
] satisfies [number, number][])
  test(`Scene coordinates stay invertible and clamped at ${width}x${height}`, () => {
    const region = { x: 6, y: 6, w: 598, h: 550 }
    for (const zoom of [1, 2, 4])
      for (const focus of [
        { x: -100, y: -100 },
        { x: 300, y: 260 },
        { x: 1000, y: 1000 },
      ]) {
        const l = fitRegion(width, height, region, zoom, focus)
        assert.ok(
          l.x >= 6 && l.y >= 6 && l.x + l.w <= 604.001 && l.y + l.h <= 556.001,
        )
        const point = scenePoint(
          l.dx + (l.w * l.scale) / 2,
          l.dy + (l.h * l.scale) / 2,
          l,
        )
        if (point === null) {
          throw new Error('Missing scene point')
        }
        assert.ok(Math.abs(point.x - (l.x + l.w / 2)) <= 1)
        assert.ok(Math.abs(point.y - (l.y + l.h / 2)) <= 1)
        assert.equal(scenePoint(-10, -10, l), null)
      }
  })
test('Recruitment respects stock, gold and special resource limits', () => {
  assert.equal(
    affordable(
      { count: 20, cost: [0, 0, 0, 0, 1, 0, 100] },
      [0, 0, 0, 0, 3, 0, 1000],
    ),
    3,
  )
  assert.equal(
    affordable(
      { count: 2, cost: [0, 0, 0, 0, 0, 0, 100] },
      [0, 0, 0, 0, 0, 0, 1000],
    ),
    2,
  )
  assert.equal(affordable({ count: 2, cost: [0, 0, 0, 0, 0, 0, 100] }, []), 0)
})
test('Construction explains exhausted daily allowance and missing resources', () => {
  assert.match(buildReason(5), /jour/)
  assert.match(buildReason(6), /Ressources/)
})

test('Battle framing includes the top queue and bottom edge without cropping in either orientation', async () => {
  const { BATTLE_REGION, battleHex, mapDrag } =
    await import('../web/mobile-layout.mjs')
  for (const [w, h] of [
    [390, 293],
    [512, 345],
    [360, 260],
  ] satisfies [number, number][]) {
    const l = fitRegion(w, h, BATTLE_REGION)
    assert.equal(l.x, 0)
    assert.equal(l.y, 0)
    assert.equal(l.w, 800)
    assert.equal(l.h, 600)
    assert.deepEqual(scenePoint(l.dx, l.dy, l), { x: 0, y: 0 })
    assert.deepEqual(
      scenePoint(l.dx + 800 * l.scale, l.dy + 600 * l.scale, l),
      { x: 800, y: 600 },
    )
  }
  assert.deepEqual(mapDrag(30, -15, 1.5), { x: -20, y: 10 })
  for (let row = 0; row < 11; row++) {
    const p = { x: 36 + (row % 2 === 0 ? 22 : 0) + 44 * 8, y: 112 + 42 * row }
    assert.deepEqual(battleHex(p), p)
    assert.deepEqual(battleHex({ x: p.x + 3, y: p.y - 2 }), p)
  }
})
test('Town panorama fills the scene, keeps taps invertible and reaches both ends without stretching', async () => {
  const { fitTown } = await import('../web/mobile-layout.mjs')
  for (const [w, h] of [
    [390, 610],
    [750, 275],
    [474, 205],
  ] satisfies [number, number][]) {
    const l = fitTown(w, h)
    assert(Math.abs(l.w * l.scale - w) < 0.001)
    assert(Math.abs(l.h * l.scale - h) < 0.001)
    assert(l.x >= 0 && l.y >= 0 && l.x + l.w <= 800.001 && l.y + l.h <= 374.001)
    const left = fitTown(w, h, { x: 0, y: 0 }),
      right = fitTown(w, h, { x: 800, y: 374 })
    assert.equal(left.x, 0)
    assert(Math.abs(right.x + right.w - 800) < 0.001)
    const p = scenePoint(w / 2, h / 2, l)
    if (p === null) {
      throw new Error('Missing town point')
    }
    assert(Math.abs(p.x - (l.x + l.w / 2)) <= 1)
    const whole = fitTown(w, h, null, true)
    assert.equal(whole.w, 800)
    assert.equal(whole.h, 374)
  }
})

test('Mobile map nav buttons sit on a single line and town actions have valid icons', async () => {
  const fs = await import('node:fs/promises')
  const mount = await fs.readFile(
    new URL('../src/browser/mobile-shell-mount.mts', import.meta.url),
    'utf8',
  )
  const h3css = await fs.readFile(
    new URL('../web/h3-theme.css', import.meta.url),
    'utf8',
  )
  const eqcss = await fs.readFile(
    new URL('../web/hero-equipment.css', import.meta.url),
    'utf8',
  )
  const upcss = await fs.readFile(
    new URL('../web/mobile-upgrade.css', import.meta.url),
    'utf8',
  )
  assert.match(
    h3css,
    /#mobile-app\[data-mode=map\]\s*\.mobile-nav\{\s*grid-template-columns:\s*repeat\(4,\s*minmax\(0,\s*1fr\)\)/,
  )
  assert.match(
    upcss,
    /#mobile-app\[data-mode=map\]\s*\.mobile-nav:not\(:has\(>\[data-ui=hero-exchange\]\)\)>\[data-ui=endturn\]\{\s*grid-column:\s*auto\s*\}/,
  )
  const { townActionIcon } = await import('../web/town-action-icons.mjs')
  assert.match(townActionIcon('build'), /^data:image\/svg\+xml,/)
  assert.match(mount, /warmTownActionIcons\(\)/)
  assert.match(eqcss, /touch-action:\s*pan-x/)
  assert.match(eqcss, /border-image:\s*none/)
})
