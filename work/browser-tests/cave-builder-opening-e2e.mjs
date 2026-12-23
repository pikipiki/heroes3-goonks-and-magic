import assert from 'node:assert/strict'
import {
  assertInside,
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
const languages = {
  fr: {
    builder: 'Bâtisseur',
    close: 'Fermer',
    intro: /démolitions restantes/,
    idle: 'Choisis une action.',
  },
  en: {
    builder: 'Builder',
    close: 'Close',
    intro: /demolitions remaining/,
    idle: 'Choose an action.',
  },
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
    await panel.getByRole('button', { name: words.close }).tap()
    await panel.waitFor({ state: 'detached' })
  }
  assert.deepEqual(
    positions,
    positions.map(() => positions[0]),
    'Every opening starts at the same place ' + JSON.stringify(size),
  )
}

await forEachBrowser(async ({ name, browser }) => {
  for (const [language, words] of Object.entries(languages)) {
    const page = await browser.newPage({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const bridge = await openEngineBridge(page)
    for (const size of viewports) await checkOpenings(page, bridge, size, words)
    assert.deepEqual(bridge.commands(), [], 'Opening never orders a demolition')
    assert.deepEqual(bridge.errors, [])
    await page.close()
    console.log('PASS', name, language, openings, 'openings start at the top')
  }
})
