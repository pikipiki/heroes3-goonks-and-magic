import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium, webkit } from 'playwright-core'
import { savedLanguage, eventually } from './engine-bridge-fixture.mjs'
import { silenceTestAudio } from './silent-audio.mjs'

const origin = process.env.GOONK_TEST_ORIGIN || 'http://127.0.0.1:8782'
const siteRoot = process.env.GOONK_TEST_SITE_ROOT
const language = process.env.ARMY_LANGUAGE || 'fr'
const engine = process.env.ARMY_BROWSER === 'webkit' ? webkit : chromium
const installLimit = 240000
const actionLimit = 120000
const labels = {
  fr: {
    start: 'Nouvelle aventure',
    preview: /^Aperçu du terrain de la carte/,
    map: 'Carte d’aventure',
    begin: /^Commencer l’aventure/,
    towns: 'Villes',
    more: 'Autres actions',
    armies: 'Armées',
    sheet: 'Organiser les armées',
    split: 'Scinder',
    amount: 'Nombre de créatures à séparer',
    transfer: /^Tout transférer/,
  },
  en: {
    start: 'New adventure',
    preview: /^Map terrain preview/,
    map: 'Adventure map',
    begin: /^Start adventure/,
    towns: 'Towns',
    more: 'More actions',
    armies: 'Armies',
    sheet: 'Organize armies',
    split: 'Split',
    amount: 'Number of creatures to split',
    transfer: /^Transfer all/,
  },
}[language]
const slotPattern = /, (?:emplacement|slot) \d : /u
const overflow = /(?:Plus|More|Autres actions|More actions)$/u

const browser = await engine.launch({ headless: true })
const context = await browser.newContext({
  viewport: { width: 430, height: 873 },
  hasTouch: true,
  storageState: savedLanguage(language, origin),
})
const page = await context.newPage()
const pageErrors = []
page.on('pageerror', (error) => pageErrors.push(error.message))
const button = (name, options) =>
  page.getByRole('button', { name, exact: true, ...options })

async function enterTown() {
  await silenceTestAudio(page)
  if (siteRoot) {
    const manifest = await page.request.get(`${origin}/engine-build.json`)
    assert(manifest.ok())
    assert.deepEqual(
      await manifest.body(),
      await readFile(join(siteRoot, 'engine-build.json')),
    )
  }
  await page.goto(`${origin}/?mobile=1`)
  await button(labels.start).tap({ timeout: installLimit })
  await button(labels.preview, { exact: false }).tap({ timeout: actionLimit })
  await page
    .getByRole('dialog', { name: labels.map })
    .getByRole('button', { name: /Goonks — Trésors de WoG XL/ })
    .tap()
  await button(labels.begin, { exact: false }).tap({ timeout: actionLimit })
  await button(labels.towns).tap({ timeout: actionLimit })
  await button(labels.more).tap({ timeout: actionLimit })
  await page.getByRole('menuitem', { name: labels.armies, exact: true }).tap()
}

function describeArmy(region) {
  const slots = region.getByRole('button', { name: slotPattern })
  const read = async () => {
    const buttons = await slots.all()
    const names = await Promise.all(
      buttons.map((slot) => slot.getAttribute('aria-label')),
    )
    return names.map((label) => {
      const [, creature, count] =
        label.match(/ \d : (.+), (\d+) (?:créatures|creatures)$/) ?? []
      return creature ? { creature, count: Number(count) } : null
    })
  }
  return {
    slots,
    read,
    transfer: region.getByRole('button', { name: labels.transfer }),
  }
}

const totalCreatures = (slots) =>
  slots.reduce((total, troop) => total + (troop?.count || 0), 0)

const armiesBecome = (armies, accept, message) =>
  eventually(
    () => Promise.all(armies.map((army) => army.read())),
    (slots) => accept(...slots),
    message,
    actionLimit,
  )

async function selectSplitAndMove(panel, armies) {
  const [garrison, hero] = armies
  const split = panel.getByRole('checkbox', { name: labels.split })
  assert(await split.isDisabled())
  const garrisonSlots = await garrison.read()
  const heroSlots = await hero.read()
  assert.equal(garrisonSlots.length, 7)
  assert.equal(heroSlots.length, 7)
  const sourceSlot = heroSlots.findIndex((troop) => troop?.count > 1)
  const freeSlot = garrisonSlots.findIndex((troop) => !troop)
  assert(sourceSlot >= 0 && freeSlot >= 0)
  const { creature, count } = heroSlots[sourceSlot]
  await hero.slots.nth(sourceSlot).tap()
  await panel.getByText(labels.split, { exact: true }).tap()
  assert(await split.isChecked())
  await panel.getByRole('spinbutton', { name: labels.amount }).fill('1')
  await garrison.slots.nth(freeSlot).tap()
  await armiesBecome(
    armies,
    (garrisonNow, heroNow) =>
      garrisonNow[freeSlot]?.creature === creature &&
      garrisonNow[freeSlot].count === 1 &&
      heroNow[sourceSlot]?.creature === creature &&
      heroNow[sourceSlot].count === count - 1,
    'One creature leaves the hero for the garrison',
  )
  await panel
    .getByText(/^(?:Choisis une troupe|Choose a unit), /u)
    .waitFor({ timeout: actionLimit })
  return totalCreatures(garrisonSlots) + totalCreatures(heroSlots)
}

async function tapAfterScroll(control) {
  await control.scrollIntoViewIfNeeded()
  await control.tap()
}

async function checkBulkTransfers(panel, armies, initialTotal) {
  const [garrison, hero] = armies
  await tapAfterScroll(hero.transfer)
  await armiesBecome(
    armies,
    (garrisonNow, heroNow) =>
      garrisonNow.every((troop) => !troop) &&
      totalCreatures(heroNow) === initialTotal,
    'The hero receives the whole garrison',
  )
  assert(await panel.isVisible())
  await page.setViewportSize({ width: 844, height: 390 })
  const menu = panel.getByRole('button', { name: overflow })
  await menu.waitFor()
  const bounds = await menu.boundingBox()
  assert(bounds?.height >= 48, 'The landscape actions menu has a 48 px target')
  await tapAfterScroll(garrison.transfer)
  await armiesBecome(
    armies,
    (garrisonNow, heroNow) =>
      totalCreatures(heroNow) === 1 &&
      totalCreatures(garrisonNow) === initialTotal - 1,
    'The hero keeps its last creature',
  )
  assert(await panel.isVisible())
}

try {
  await enterTown()
  const panel = page.getByRole('dialog', { name: labels.sheet, exact: true })
  await panel.waitFor()
  console.log('Native town ready')
  const regions = panel.getByRole('region')
  assert.equal(await regions.count(), 2)
  const armies = [describeArmy(regions.first()), describeArmy(regions.last())]
  const initialTotal = await selectSplitAndMove(panel, armies)
  console.log('Native split confirmed')
  await checkBulkTransfers(panel, armies, initialTotal).catch(async (error) => {
    console.error('Army panel at the failure:', await panel.innerText())
    throw error
  })
  assert.deepEqual(pageErrors, [])
  console.log(
    'PASS native split, bulk transfers in both directions, and retention of the last creature',
  )
} finally {
  await browser.close()
}
