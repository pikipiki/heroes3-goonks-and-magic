import assert from 'node:assert/strict'
import {
  assertInside,
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const viewports = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 716, height: 279 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
]
const upgradeCommand = 59
const languages = {
  fr: {
    dialog: 'Aperçu de la créature',
    unit: 'Élémentaire de l’Air',
    upgraded: 'Élémentaire amélioré',
    upgrade: 'Améliorer en',
    region: 'Évolutions de créature',
  },
  en: {
    dialog: 'Creature overview',
    unit: 'Air Elemental',
    upgraded: 'Upgraded elemental',
    upgrade: 'Upgrade to',
    region: 'Creature upgrades',
  },
}

function creatureState(words, count) {
  const unit = {
    id: 0,
    name: words.unit,
    count: 12,
    attack: 9,
    defense: 9,
    health: 25,
    speed: 7,
    damageMin: 2,
    damageMax: 8,
    cost: [0, 0, 0, 0, 0, 0, 250],
    nativeFlags: { flying: true },
    abilities: ['Special ability. '.repeat(10)],
    description: 'A complete creature description. '.repeat(20),
  }
  return {
    mode: 'creature',
    turn: true,
    resources: [999, 999, 999, 999, 999, 999, 999999],
    creatureUnit: unit,
    previewUnits: [unit],
    creatureUpgrades: Array.from({ length: count }, (_entry, index) => ({
      ...unit,
      id: index + 1,
      name: `${words.upgraded} ${index + 1}`,
      cost: [index ? 5 : 0, 0, 0, 0, 0, 0, 3000 + index * 100],
      affordable: index !== 2,
    })),
  }
}

async function checkActions(dialog, words, size, count) {
  const message = JSON.stringify({ size, count })
  const region = dialog.getByRole('region', { name: words.region })
  await region
    .getByRole('button')
    .nth(count - 1)
    .waitFor()
  assert.equal(
    await region.getByRole('button').count(),
    count,
    'Every native choice stays available ' + message,
  )
  for (let index = 1; index <= count; index++) {
    const button = region.getByRole('button', {
      name: `${words.upgrade} ${words.upgraded} ${index}`,
      exact: true,
    })
    await button.scrollIntoViewIfNeeded()
    const box = await visibleBox(button, message)
    assert(box.width >= 48 && box.height >= 48, 'Touch target ' + message)
    assertInside(box, { x: 0, y: 0, ...size }, 'Reachable action ' + message)
    assert.equal(await button.isEnabled(), index !== 3, 'Price rule ' + message)
    if (index !== 3) await button.tap({ trial: true })
  }
}

async function checkUpgrade(bridge, dialog, words, state) {
  const button = dialog.getByRole('button', {
    name: `${words.upgrade} ${words.upgraded} 1`,
    exact: true,
  })
  await button.scrollIntoViewIfNeeded()
  await bridge.clear()
  await button.tap()
  await bridge.lastCommand([upgradeCommand, 1])
  assert.equal(bridge.commands().length, 1, 'One native upgrade command')
  assert(await button.isDisabled(), 'A pending upgrade refuses a second tap')
  const refused = structuredClone(state)
  refused.creatureUpgrades[0].affordable = false
  await bridge.replace(refused)
  assert(await button.isDisabled(), 'An unaffordable upgrade stays disabled')
}

async function checkViewport(page, bridge, words, size) {
  const dialog = page.getByRole('dialog', { name: words.dialog })
  const heading = dialog.getByRole('heading', { name: words.unit, exact: true })
  for (const count of [1, 3]) {
    await page.setViewportSize(size)
    await bridge.replace(creatureState(words, 0))
    await dialog
      .getByRole('region', { name: words.region })
      .waitFor({ state: 'detached' })
    const state = creatureState(words, count)
    await bridge.replace(state)
    await checkActions(dialog, words, size, count)
    await eventually(
      () => heading.boundingBox(),
      (box) => box && box.y >= 0 && box.y + box.height <= size.height,
      'The creature name stays on screen',
    )
    await checkUpgrade(bridge, dialog, words, state)
  }
}

await forEachBrowser(async ({ name, browser }) => {
  for (const [language, words] of Object.entries(languages)) {
    const page = await browser.newPage({
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const bridge = await openEngineBridge(page)
    for (const size of viewports) await checkViewport(page, bridge, words, size)
    const combat = creatureState(words, 0)
    Object.assign(combat.creatureUnit, {
      inCombat: true,
      currentHealth: 20,
      remainingRetaliations: 1,
    })
    await bridge.replace(combat)
    await page
      .getByRole('region', { name: words.region })
      .waitFor({ state: 'detached' })
    assert.deepEqual(bridge.errors, [])
    await page.close()
    console.log('PASS', name, language, 'creature upgrades on five screens')
  }
})
