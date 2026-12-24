import assert from 'node:assert/strict'
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'

const web = path.resolve(import.meta.dirname, '../../web')
const insetPattern =
  /env\(\s*safe-area-inset-(top|right|bottom|left)\s*(?:,[^()]*)?\)/g
const styles = readdirSync(web, { recursive: true })
  .filter((name) => name.endsWith('.css'))
  .map((name) => [name, readFileSync(path.join(web, name), 'utf8')])
  .filter(([, text]) => text.includes('safe-area-inset-'))
const indicatorShare = 0.45
const phones = [
  { width: 430, height: 932, insets: { top: 62, bottom: 34 } },
  { width: 393, height: 852, insets: { top: 59, bottom: 34 } },
  { width: 932, height: 430, insets: { left: 62, right: 62, bottom: 21 } },
  { width: 360, height: 640, insets: {} },
]
const languages = {
  fr: {
    overview: 'Aperçu de la créature',
    upgrade: /^Améliorer en/,
    close: 'Fermer',
    commands: ['Marcher', 'Fin tour'],
    settings: 'Réglages',
  },
  en: {
    overview: 'Creature overview',
    upgrade: /^Upgrade to/,
    close: 'Close',
    commands: ['Move', 'End turn'],
    settings: 'Settings',
  },
}
const unit = {
  id: 1,
  name: 'Leviathan',
  attack: 29,
  defense: 20,
  damageMin: 30,
  damageMax: 55,
  health: 300,
  speed: 12,
  description: 'Souffle sur deux cases. Provoque la peur et y résiste.',
  abilities: ['{Souffle} Attaque de souffle sur deux hexagones.'],
}
const upgrade = {
  ...unit,
  id: 2,
  name: 'Leviathan II',
  cost: [0, 0, 0, 0, 0, 0, 100, 0],
  affordable: true,
}
const kingdom = {
  turn: true,
  day: 1,
  resources: [30, 10, 30, 10, 10, 10, 19500, 0],
}
const map = {
  ...kingdom,
  mode: 'map',
  heroId: 1,
  heroName: 'Hero',
  heroes: [{ id: 1, index: 0, name: 'Hero', movement: 100 }],
}

function phoneStyles(folder, insets) {
  return Object.fromEntries(
    styles.map(([name, text]) => {
      const file = path.join(folder, name.replaceAll(path.sep, '-'))
      const applied = text.replace(
        insetPattern,
        (_match, side) => `${insets[side] ?? 0}px`,
      )
      assert(!applied.includes('safe-area-inset-'), name + ' is converted')
      writeFileSync(file, applied)
      return [name, file]
    }),
  )
}

function assertSafe(box, phone, message) {
  const { top = 0, left = 0, bottom = 0 } = phone.insets
  const place = `${message} ${JSON.stringify({ box, phone })}`
  assert(box.y >= top - 1, 'Below the camera area ' + place)
  assert(box.x >= left - 1, 'Beside the camera area ' + place)
  assert(
    box.bottom <= phone.height - bottom * indicatorShare + 1,
    'Above the home indicator ' + place,
  )
}

async function checkOverview({ page, bridge, phone, words, upgrades }) {
  await bridge.replace({
    ...kingdom,
    mode: 'creature',
    creatureUnit: unit,
    creatureUpgrades: upgrades,
  })
  const dialog = page.getByRole('dialog', { name: words.overview })
  const panel = await visibleBox(dialog, 'The overview opens')
  const { bottom = 0 } = phone.insets
  const edge = phone.height - bottom * indicatorShare
  assert(
    Math.abs(panel.bottom - edge) <= 1,
    'No strip below the overview ' + JSON.stringify({ panel, edge }),
  )
  assertSafe(panel, phone, 'overview')
  assert.equal(await page.getByRole('navigation').count(), 0)
  const close = dialog.getByRole('button', { name: words.close, exact: true })
  assertSafe(await visibleBox(close, 'Close'), phone, 'close')
  for (const { name } of upgrades) {
    const action = dialog.getByRole('button', { name: words.upgrade })
    await action.scrollIntoViewIfNeeded()
    assertSafe(await visibleBox(action, name), phone, 'upgrade')
    await action.tap({ trial: true })
  }
}

async function checkMapCommands({ page, bridge, phone, words }) {
  await bridge.replace(map)
  for (const name of words.commands) {
    const command = page.getByRole('button', { name })
    assertSafe(await visibleBox(command, name), phone, name)
  }
}

async function checkMenu({ page, bridge, phone, words }) {
  await bridge.replace(map)
  await page.getByRole('button', { name: /^(Menu du jeu|Game menu)$/ }).tap()
  const menu = page.getByRole('dialog', { name: /^H[eé]ro(es|s) Goonk$/ })
  for (const name of [words.settings, words.close]) {
    const button = menu.getByRole('button', { name, exact: true })
    assertSafe(await visibleBox(button, name), phone, 'menu ' + name)
  }
  await menu.getByRole('button', { name: words.close, exact: true }).tap()
  await menu.waitFor({ state: 'hidden' })
}

async function checkPhone(browser, phone, folder) {
  const { width, height, insets } = phone
  const overrides = phoneStyles(folder, insets)
  for (const [language, words] of Object.entries(languages)) {
    const page = await browser.newPage({
      viewport: { width, height },
      hasTouch: true,
      storageState: savedLanguage(language),
    })
    const bridge = await openEngineBridge(page, { overrides })
    const journey = { page, bridge, phone, words }
    await checkMapCommands(journey)
    await checkMenu(journey)
    await checkOverview({ ...journey, upgrades: [] })
    await checkOverview({ ...journey, upgrades: [upgrade] })
    await page.setViewportSize({ width: height, height: width })
    await bridge.settle()
    await page.setViewportSize({ width, height })
    await checkOverview({ ...journey, upgrades: [upgrade] })
    assert.deepEqual(bridge.errors, [])
    await page.close()
  }
}

const folder = mkdtempSync(path.join(tmpdir(), 'goonk-safe-areas-'))
try {
  await forEachBrowser(async ({ name, browser }) => {
    for (const phone of phones) await checkPhone(browser, phone, folder)
    console.log('PASS', name, phones.length, 'phones keep their safe areas')
  })
} finally {
  rmSync(folder, { recursive: true })
}
