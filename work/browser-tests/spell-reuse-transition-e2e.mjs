import assert from 'node:assert/strict'
import { forEachBrowser, openEngineBridge } from './engine-bridge-fixture.mjs'

const arrow = {
  id: 15,
  name: 'Magic Arrow',
  description: 'Deals damage.',
  level: 1,
  cost: 5,
  enabled: true,
  target: 'enemy',
}
const bolt = {
  id: 16,
  name: 'Ice Bolt',
  description: 'Slows down.',
  level: 2,
  cost: 5,
  enabled: true,
  target: 'enemy',
}
const emptyBook = {
  readOnly: false,
  inCombat: true,
  combatSpells: true,
  scrollable: true,
  mana: 30,
  manaLimit: 40,
  school: -1,
  page: 0,
  pages: 1,
  spells: [arrow],
}

function createJourney(page, bridge) {
  const sheet = page.getByRole('dialog', { name: 'Spellbook' })
  const list = sheet.getByLabel('Spells', { exact: true })
  const openBook = (book, heroId = 1) =>
    bridge.replace({
      mode: 'spellbook',
      heroId,
      heroMana: 30,
      spellbook: { ...emptyBook, ...book },
    })
  const battle = (spellTargeting, heroMana = 25) =>
    bridge.replace({
      mode: 'battle',
      heroId: 1,
      heroMana,
      canAct: !spellTargeting,
      spellTargeting,
    })
  return {
    bridge,
    list,
    openBook,
    battle,
    sheet,
    cast: sheet.getByRole('button', { name: /^Choose target/ }),
    reuse: sheet
      .getByRole('button', { name: /^(Reuse last spell|Magic Arrow|Ice Bolt)/ })
      .first(),
    cancelTarget: async (book) => {
      await battle(true)
      await battle(false)
      await openBook(book)
    },
  }
}

async function keepConfirmedSpell({
  bridge,
  list,
  openBook,
  battle,
  cast,
  reuse,
  cancelTarget,
}) {
  await openBook({})
  assert(await reuse.isDisabled())
  await list.getByRole('button', { name: 'Magic Arrow' }).click()
  await cast.click()
  await bridge.lastCommand([49, 15])
  await battle(false, 30)
  await battle(true, 30)
  await battle(false, 30)
  await battle(false, 25)
  await openBook({ mana: 25 })
  assert(
    await reuse.isEnabled(),
    'Successful cast survives intermediate battle snapshots',
  )
  await reuse.getByText('Magic Arrow', { exact: true }).waitFor()
  await bridge.clear()
  await reuse.click()
  await bridge.lastCommand([49, 15])
  assert.equal(bridge.commands().length, 1)
  await cancelTarget({ mana: 25 })
  await reuse.getByText('Magic Arrow', { exact: true }).waitFor()
}

async function ignoreCanceledSelection({
  bridge,
  list,
  openBook,
  cast,
  reuse,
  cancelTarget,
}) {
  const book = { mana: 25, spells: [arrow, bolt] }
  await openBook(book)
  await list.getByRole('button', { name: 'Ice Bolt' }).click()
  await cast.click()
  await bridge.lastCommand([49, 16])
  await cancelTarget(book)
  await reuse.getByText('Magic Arrow', { exact: true }).waitFor()
  assert(await reuse.isEnabled())
  await openBook(book, 2)
  assert(await reuse.isDisabled(), 'History is separate for each hero')
  await openBook({ ...book, mana: 2 })
  assert(await reuse.isDisabled(), 'Insufficient mana still disables reuse')
}

async function inspectReadOnly({ bridge, sheet, list, openBook }) {
  await openBook({ readOnly: true, spells: [arrow, bolt] })
  await bridge.clear()
  await sheet.getByText(/read only/).waitFor()
  const labels = await sheet.getByRole('button').allTextContents()
  assert.equal(
    labels.length,
    3,
    'Read-only spellbooks expose no casting controls: ' + labels,
  )
  await list.getByRole('button', { name: 'Ice Bolt' }).click()
  await sheet.getByRole('heading', { name: 'Ice Bolt', level: 3 }).waitFor()
  await bridge.settle()
  assert.deepEqual(
    bridge.commands(),
    [],
    'Inspecting a spell sends no cast request',
  )
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const bridge = await openEngineBridge(page)
  const journey = createJourney(page, bridge)
  await keepConfirmedSpell(journey)
  await ignoreCanceledSelection(journey)
  await inspectReadOnly(journey)
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'late mana, intermediate targeting states, canceled selection and per-hero history',
  )
})
