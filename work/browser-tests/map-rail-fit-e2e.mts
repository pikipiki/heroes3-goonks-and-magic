import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

import type { Locator, Page } from 'playwright-core'
import type { FrameEdges } from './map-rail-fit-e2e.types.mts'

const viewports = [
  { width: 716, height: 223 },
  { width: 716, height: 279 },
  { width: 568, height: 320 },
  { width: 873, height: 430 },
  { width: 932, height: 430 },
]
const heroNames: [string, string, string] = [
  'Gardien de Bubu',
  'Gardien de DioupDioup',
  'Gretchin',
]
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

async function edges(locator: Locator): Promise<FrameEdges> {
  const box = await locator.boundingBox()

  if (box === null) {
    throw new Error('Missing map control bounds')
  }

  return {
    left: box.x,
    top: box.y,
    right: box.x + box.width,
    bottom: box.y + box.height,
  }
}

function overlaps(first: FrameEdges, second: FrameEdges): boolean {
  const width =
    Math.min(first.right, second.right) - Math.max(first.left, second.left)
  const height =
    Math.min(first.bottom, second.bottom) - Math.max(first.top, second.top)
  return width > 1 && height > 1
}

async function checkCalendar(page: Page, size: string): Promise<void> {
  const calendar = page.getByRole('button', { name: /^Jour 1 / })
  const frame = await edges(calendar)
  for (const text of ['1J 1S 1M', 'Recrues', '7 j']) {
    const line = await edges(calendar.getByText(text, { exact: true }))
    assert(
      line.top >= frame.top + 2 && line.bottom <= frame.bottom - 2,
      `${size}: the calendar text stays inside its border ${JSON.stringify({ text, line, frame })}`,
    )
  }
}

async function checkHero(navigation: Locator, size: string): Promise<void> {
  const card = navigation.getByRole('button', {
    name: /^Gardien de Bubu/,
    pressed: true,
  })
  const name = await edges(card.getByText(heroNames[0], { exact: true }))
  const points = await edges(card.getByText(/^1\s000\s000 M$/))
  for (const text of ['Magie 970/10', 'Sans grimoire']) {
    const magic = await edges(card.getByText(text, { exact: true }))
    assert(!overlaps(name, magic), `${size}: hero name clears ${text}`)
    assert(!overlaps(points, magic), `${size}: movement clears ${text}`)
  }
  const summary = await edges(
    navigation.getByRole('region', { name: /^Déplacements et magie/ }),
  )
  const rail = await edges(navigation)
  assert(
    rail.right - summary.right <= 6,
    `${size}: the hero bar spans the command rail`,
  )
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    hasTouch: true,
    storageState: savedLanguage('fr'),
  })
  const bridge = await openEngineBridge(page)
  const navigation = page.getByRole('navigation', { name: 'Actions du jeu' })
  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await bridge.replace(mapState)
    await navigation.getByRole('button', { name: /^Gardien de Bubu/ }).waitFor()
    await bridge.settle()
    const size = `${viewport.width}x${viewport.height}`
    await checkCalendar(page, size)
    await checkHero(navigation, size)
  }
  assert.deepEqual(bridge.errors, [])
  console.log('PASS', name, 'map rail fits short landscapes')
})
