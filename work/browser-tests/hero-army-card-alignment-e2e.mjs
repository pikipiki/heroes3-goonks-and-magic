import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'
import { screenCases, stateFor } from './material-screen-cases.mjs'

const words = {
  fr: {
    army: /^Armée/,
    names: [
      'Vermine',
      'Magog ailé',
      'Cerbère astral',
      'Démon aux cornes acérées',
      'Maître des abîmes',
      'Éfrit rajah',
      'Archidiable',
    ],
  },
  en: {
    army: /^Army/,
    names: [
      'Imp',
      'Winged Magog',
      'Astral Cerberus',
      'Sharp Horned Demon',
      'Pit Lord',
      'Efreet Sultan',
      'Arch Devil',
    ],
  },
}
const bottom = (box) => box.y + box.height

function armyState(names) {
  const state = stateFor(screenCases.find(([key]) => key === 'hero-army'))
  const [army] = state.armies
  const [first] = army.slots
  army.slots = names.map((name, index) => ({
    ...first,
    id: index,
    name,
    damageMin: 45,
    damageMax: 90,
  }))
  return state
}

async function openArmy(page, size, label) {
  const combo = page.getByRole('dialog').getByRole('combobox')
  await combo.waitFor()
  const trigger = await combo.boundingBox()
  await combo.click()
  const below = size.height - bottom(trigger) - 12
  const expected = below >= 160 || below >= trigger.y - 12 ? 'down' : 'up'
  const popup = page.locator('[data-ui-select-direction=' + expected + ']')
  await popup.waitFor()
  await page.getByRole('option', { name: label }).click({ trial: true })
  const box = await popup.boundingBox()
  assert(
    expected === 'down'
      ? box.y >= bottom(trigger) - 1
      : bottom(box) <= trigger.y + 1,
    'Hero navigation follows the shared adaptive direction',
  )
  await page.getByRole('option', { name: label }).click()
  return page.getByRole('region', { name: label })
}

async function measureStats(card) {
  const first = await card.getByRole('term').first().boundingBox()
  const last = await card.getByRole('definition').last().boundingBox()
  return { y: first.y, height: bottom(last) - first.y }
}

async function measureCards(region, names) {
  const cards = []
  for (const name of names) {
    const card = region.getByRole('button', {
      name: new RegExp('^' + name + ' ×'),
    })
    cards.push({
      name,
      card: await card.boundingBox(),
      title: await card.getByText(name, { exact: true }).boundingBox(),
      stats: await measureStats(card),
    })
  }
  return cards
}

function checkCards(cards) {
  for (const { name, card, title, stats } of cards) {
    assert(stats.height <= 76, 'Stats fit their fixed block: ' + name)
    assert(
      Math.abs(stats.height - cards[0].stats.height) < 1,
      'Every card gives its stats the same height: ' + name,
    )
    assert(
      bottom(title) <= stats.y + 1,
      'Full name stays above its stats: ' + name,
    )
    assert(
      bottom(stats) <= bottom(card) + 1,
      'Stats stay in their card: ' + name,
    )
    for (const other of cards.filter(
      (entry) => Math.abs(entry.card.y - card.y) < 1,
    ))
      assert(
        Math.abs(bottom(stats) - bottom(other.stats)) < 1,
        'Wrapped names align their stat blocks: ' + name + ', ' + other.name,
      )
  }
}

await forEachBrowser(async ({ name, browser }) => {
  for (const language of ['fr', 'en'])
    for (const size of [
      { width: 320, height: 568 },
      { width: 360, height: 659 },
      { width: 716, height: 279 },
      { width: 844, height: 390 },
    ]) {
      const context = await browser.newContext({
        viewport: size,
        hasTouch: true,
        serviceWorkers: 'block',
        storageState: savedLanguage(language),
      })
      const page = await context.newPage()
      const bridge = await openEngineBridge(page)
      const { army, names } = words[language]
      await bridge.replace(armyState(names))
      const region = await openArmy(page, size, army)
      checkCards(await measureCards(region, names))
      if (language === 'fr' && size.width === 360)
        await page.screenshot({
          path: '/tmp/hero-army-alignment-' + name + '.png',
        })
      assert.deepEqual(bridge.errors, [])
      await context.close()
    }
  console.log(
    'PASS',
    name,
    'uniform stat height and row alignment for short/wrapped unit names, seven slots, FR/EN portrait/landscape',
  )
})
