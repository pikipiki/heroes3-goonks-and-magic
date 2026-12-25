import assert from 'node:assert/strict'
import {
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const castCommand = 49
const sizes = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 568, height: 320 },
]
const spell = (identifier, name, change = {}) => ({
  id: identifier,
  name,
  cost: 5,
  level: 1,
  enabled: true,
  description: 'A magical attack against the selected target.',
  target: 'enemy',
  ...change,
})
const spells = [
  spell(15, 'Magic Arrow'),
  spell(16, 'Ice Bolt', { enabled: false }),
  spell(17, 'Lightning Bolt', { target: 'none' }),
]
const hero = {
  heroId: 1,
  heroName: 'Xarfax',
  turn: true,
  day: 16,
  heroMana: 30,
}

function createJourney(page, bridge) {
  const book = page.getByRole('dialog', { name: 'Spellbook' })
  const settings = page.getByRole('dialog', { name: 'Settings' })
  const showMap = async () => {
    await bridge.replace({ ...hero, mode: 'map' })
    await book.waitFor({ state: 'hidden' })
  }
  const choose = async (name) => {
    await book.getByRole('button', { name: new RegExp('^' + name) }).tap()
    await bridge.settle()
  }
  return {
    book,
    reopen: async (readOnly = false) => {
      await showMap()
      await bridge.replace({
        ...hero,
        mode: 'spellbook',
        spellbook: {
          mana: 30,
          manaLimit: 40,
          combatSpells: true,
          scrollable: true,
          page: 0,
          pages: 1,
          school: -1,
          inCombat: true,
          readOnly,
          spells,
        },
      })
      await book.waitFor()
      await bridge.clear()
    },
    expectSelectionOnly: async (name, message) => {
      await choose(name)
      assert.deepEqual(bridge.commands(castCommand), [], message)
    },
    expectImmediateCast: async (name, expected, message) => {
      await choose(name)
      assert.deepEqual(
        bridge.commands(castCommand).map((command) => command[1]),
        [expected],
        message,
      )
    },
    confirm: async (label, expected) => {
      await book.getByRole('button', { name: label }).tap()
      await bridge.lastCommand([castCommand, expected])
      assert.equal(
        bridge.commands(castCommand).length,
        1,
        'One command per confirmation',
      )
    },
    setOneClick: async (before, after) => {
      await showMap()
      await page.getByRole('button', { name: 'Game menu' }).tap()
      await page.getByRole('button', { name: 'Settings', exact: true }).tap()
      const preference = settings.getByRole('checkbox', {
        name: 'One-click spell selection',
      })
      assert.equal(
        await preference.isChecked(),
        before,
        'The saved preference is shown',
      )
      await preference.setChecked(after)
      await settings.getByRole('button', { name: 'Close' }).tap()
      await settings.waitFor({ state: 'hidden' })
    },
  }
}

async function checkDefaultConfirmation(journey) {
  await journey.reopen()
  await journey.expectSelectionOnly(
    'Magic Arrow',
    'Default spell tap only selects details',
  )
  await journey.confirm(/^Choose target/, 15)
  await journey.reopen()
  await journey.expectSelectionOnly(
    'Lightning Bolt',
    'Untargeted spells also require confirmation',
  )
  await journey.book.getByRole('heading', { name: 'Lightning Bolt' }).waitFor()
  await journey.confirm(/^Cast spell/, 17)
}

async function checkOneClick(journey) {
  await journey.setOneClick(false, true)
  await journey.reopen()
  await journey.expectImmediateCast(
    'Magic Arrow',
    15,
    'Opt-in spell tap immediately starts target choice',
  )
  await journey.reopen()
  await journey.expectSelectionOnly(
    'Ice Bolt',
    'Unavailable spells cannot be chosen with one click',
  )
  await journey.reopen(true)
  await journey.expectSelectionOnly(
    'Magic Arrow',
    'Read-only books stay read-only',
  )
  await journey.setOneClick(true, false)
  await journey.reopen()
  await journey.expectSelectionOnly(
    'Magic Arrow',
    'Turning off one click restores confirmation immediately',
  )
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: sizes[0],
    hasTouch: true,
    storageState: savedLanguage('en'),
  })
  const spellImages = []
  page.on('request', (request) => {
    if (/h3-theme\/spells\/[^/]+\.png/.test(request.url()))
      spellImages.push(request.url())
  })
  const bridge = await openEngineBridge(page)
  const journey = createJourney(page, bridge)
  for (const size of sizes) {
    await page.setViewportSize(size)
    await checkDefaultConfirmation(journey)
  }
  await checkOneClick(journey)
  await page.screenshot({ path: `/tmp/goonk-spell-confirmation-${name}.png` })
  assert.deepEqual(bridge.errors, [])
  assert.deepEqual(spellImages, [])
  console.log(
    'PASS',
    name,
    'default confirmation, opt-in immediate selection, unavailable and read-only spells, portrait and landscape',
  )
})
