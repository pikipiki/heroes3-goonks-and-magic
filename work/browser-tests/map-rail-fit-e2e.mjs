import assert from 'node:assert/strict'
import { chromium, webkit } from 'playwright-core'
import { loadMatrixFixture } from './material-audit.mjs'
import { installMatrixRoutes } from './material-matrix-routes.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const fixtureUrl = 'http://localhost/matrix?mobile=1'
const viewports = [
  { width: 716, height: 223 },
  { width: 716, height: 279 },
  { width: 568, height: 320 },
  { width: 873, height: 430 },
  { width: 932, height: 430 },
]
const heroNames = ['Gardien de Bubu', 'Gardien de DioupDioup', 'Gretchin']
const mapState = {
  mode: 'map',
  turn: true,
  day: 1,
  resources: [120, 110, 120, 110, 106, 110, 101675, 100],
  hasPath: true,
  heroId: 1,
  exchangePartners: [{ id: 2, name: heroNames[1] }],
  heroes: heroNames.map((name, index) => ({
    id: index + 1,
    index,
    name,
    movement: 1000000,
    movementLimit: 2000,
    mana: 970,
    manaLimit: 10,
    hasSpellbook: false,
  })),
}

function measureRail() {
  const box = (node) => node.getBoundingClientRect()
  const calendar = document.querySelector('.mobile-calendar')
  const frame = box(calendar)
  const lines = [...calendar.children]
    .map(box)
    .filter((rect) => rect.height > 0)
  const card = document.querySelector('.hero-movement-item.is-active>button')
  const parts = [':scope>strong', ':scope>span:not(.hero-magic-status)']
    .map((selector) => card.querySelector(selector))
    .concat(card.querySelector('.hero-magic-status'))
    .map(box)
  const summary = box(document.querySelector('.hero-movement-summary'))
  const nav = box(document.querySelector('.mobile-nav'))
  return { frame, lines, parts, summary, nav }
}

function overlaps(first, second) {
  const width =
    Math.min(first.right, second.right) - Math.max(first.left, second.left)
  const height =
    Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top)
  return width > 1 && height > 1
}

async function checkViewport(page, viewport) {
  await page.setViewportSize(viewport)
  await loadMatrixFixture(page, fixtureUrl, 'fr')
  await page.evaluate((state) => {
    dispatchEvent(new CustomEvent('goonk-state', { detail: state }))
  }, mapState)
  await page.locator('.hero-movement-item.is-active').waitFor()
  const rail = await page.evaluate(measureRail)
  const size = `${viewport.width}x${viewport.height}`
  for (const line of rail.lines) {
    assert(
      line.top >= rail.frame.top + 2 && line.bottom <= rail.frame.bottom - 2,
      `${size}: the calendar text stays inside its border`,
    )
  }
  const [name, points, magic] = rail.parts
  assert(!overlaps(name, magic), `${size}: hero name clears the mana`)
  assert(!overlaps(points, magic), `${size}: movement clears the mana`)
  assert(
    rail.nav.right - rail.summary.right <= 6,
    `${size}: the hero bar spans the command rail`,
  )
}

for (const engine of [chromium, webkit]) {
  const browser = await engine.launch({ headless: true })
  try {
    const page = await browser.newPage({ hasTouch: true })
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    await silenceTestAudio(page)
    await installMatrixRoutes(page, {
      fixtureUrl,
      desktop: false,
      before: false,
      reference: '',
      matrixCases: [],
    })
    for (const viewport of viewports) await checkViewport(page, viewport)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
console.log('PASS map rail fits short landscapes')
