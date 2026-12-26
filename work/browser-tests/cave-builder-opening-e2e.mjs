import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  assertInside,
  boxesOverlap,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const openings = 10
const viewports = [
  { width: 320, height: 568 },
  { width: 568, height: 280 },
  { width: 716, height: 279 },
]
const buildViewports = [
  { width: 844, height: 340 },
  { width: 667, height: 375 },
]
const languages = {
  fr: {
    build: 'Construire',
    builder: 'Bâtisseur',
    close: 'Fermer',
    intro: /démolitions restantes/,
    idle: 'Choisis une action.',
    firstOffer: /^Démolir .* 0$/u,
    secondOffer: /^Démolir .* 1$/u,
  },
  en: {
    build: 'Build',
    builder: 'Builder',
    close: 'Close',
    intro: /demolitions remaining/,
    idle: 'Choose an action.',
    firstOffer: /^Demolish .* 0$/u,
    secondOffer: /^Demolish .* 1$/u,
  },
}
const townHall = {
  id: 4,
  key: 'core:townHall',
  name: 'Town Hall',
  built: false,
  allowed: true,
  state: 7,
  cost: [0, 0, 0, 0, 0, 0, 2500],
}
const town = {
  turn: true,
  day: 1,
  mode: 'town',
  resources: [20, 20, 20, 20, 20, 20, 10000, 0],
  heroName: 'Christian',
  heroId: 1,
  caveBuilder: {
    available: true,
    hero: 1,
    town: 2,
    remaining: 10,
    canAct: true,
    buildings: Array.from({ length: 24 }, (_entry, index) => ({
      building: index,
      name: 'Bâtiment ' + index,
      gold: 500,
      enabled: true,
      salvage: [1, 0, 2, 0, 0, 0],
    })),
  },
}

async function openedPosition(page, size, words) {
  const label = JSON.stringify(size)
  const launcher = page.getByRole('button', { name: words.builder })
  await launcher.tap()
  const panel = page.getByRole('dialog', { name: words.builder })
  await panel.getByText(words.idle).waitFor()
  await expect(panel.getByRole('button', { name: words.close })).toBeFocused()
  const intro = await visibleBox(panel.getByText(words.intro), 'intro ' + label)
  const title = await visibleBox(
    panel.getByRole('heading', { name: words.builder }),
    'title ' + label,
  )
  assertInside(intro, { x: 0, y: 0, ...size }, 'The first line shows ' + label)
  if (size.height > size.width)
    assert(intro.y >= title.bottom, 'The title clears the first line ' + label)
  return { panel, intro }
}

async function checkOfferSelection(panel, words) {
  const firstOffer = panel.getByRole('button', { name: words.firstOffer })
  const secondOffer = panel.getByRole('button', { name: words.secondOffer })

  await firstOffer.press('Space')
  await expect(firstOffer).toHaveAttribute('aria-pressed', 'true')
  await secondOffer.press('Enter')
  await expect(firstOffer).toHaveAttribute('aria-pressed', 'false')
  await expect(secondOffer).toHaveAttribute('aria-pressed', 'true')
}

async function checkOpenings(page, bridge, size, words) {
  await page.setViewportSize(size)
  await bridge.replace(town)
  const positions = []
  for (let count = 0; count < openings; count += 1) {
    const { panel, intro } = await openedPosition(page, size, words)
    await bridge.settle()
    const settled = await visibleBox(
      panel.getByText(words.intro),
      'intro after the tap',
    )
    assert.deepEqual(settled, intro, 'The opened list does not move')
    positions.push(settled.y)
    if (count === 0) {
      await checkOfferSelection(panel, words)
      await page.keyboard.press('Escape')
    } else {
      await panel.getByRole('button', { name: words.close }).tap()
    }

    await panel.waitFor({ state: 'detached' })
    await expect(
      page.getByRole('button', { name: words.builder }),
    ).toBeFocused()
  }
  assert.deepEqual(
    positions,
    positions.map(() => positions[0]),
    'Every opening starts at the same place ' + JSON.stringify(size),
  )
}

async function checkBuildOpenings(page, bridge, size, words) {
  await page.setViewportSize(size)
  await bridge.replace({ mode: 'menu' })
  await bridge.replace({ ...town, buildings: [townHall] })
  const build = page.getByRole('button', { name: words.build, exact: true })
  const launcher = await visibleBox(build, 'The build command shows')
  await build.tap()
  const panel = page.getByRole('dialog')
  const lists = page.getByRole('listbox')
  await panel.or(lists).first().waitFor()
  await bridge.settle()
  const label = JSON.stringify(size)
  assert.equal(await lists.count(), 0, 'Build opens no list ' + label)
  const category = panel.getByRole('combobox')
  const revealed = await visibleBox(category, 'The category shows ' + label)
  assert(boxesOverlap(launcher, revealed), 'The finger covers it ' + label)
  await category.tap()
  await lists.waitFor()
}

await forEachBrowser(async ({ name, browser }) => {
  for (const [language, words] of Object.entries(languages)) {
    const page = await browser.newPage({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const bridge = await openEngineBridge(page)
    for (const size of viewports) await checkOpenings(page, bridge, size, words)
    for (const size of buildViewports)
      await checkBuildOpenings(page, bridge, size, words)
    assert.deepEqual(
      bridge.commands(),
      [],
      'Choosing never orders a demolition',
    )
    assert.deepEqual(bridge.errors, [])
    await page.close()
    console.log('PASS', name, language, openings, 'openings start at the top')
  }
})
