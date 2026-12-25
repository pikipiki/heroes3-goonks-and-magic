import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import {
  assertInside,
  elementReference,
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const output = process.env.REVIEW_OUTPUT
const bookSizes = [
  { width: 390, height: 844 },
  { width: 844, height: 390 },
  { width: 568, height: 320 },
]
const battleSizes = [
  { width: 320, height: 568 },
  { width: 390, height: 844 },
  { width: 568, height: 320 },
  { width: 844, height: 390 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1180, height: 820 },
]
const worn = {
  2: {
    name: 'Amulet',
    icon: 1,
    description: 'Increases the hero’s primary skills.',
    movable: true,
  },
  17: { name: 'Spell Book', icon: 1, movable: false },
}
const heroWindow = {
  owned: true,
  name: 'Assis',
  className: 'Heretic',
  level: 3,
  mana: 3,
  manaLimit: 10,
  primarySkills: [3, 1, 3, 1],
  portrait: { x: 0, y: 0, w: 58, h: 64 },
  slots: Array.from({ length: 19 }, (_unused, slot) => ({
    slot,
    ...worn[slot],
  })),
  backpack: [{ slot: 19, allowed: false }],
}
const hero = {
  mode: 'hero',
  turn: true,
  heroName: 'Assis',
  heroId: 1,
  resources: [1, 2, 3, 4, 5, 6, 200],
  day: 19,
  heroWindow,
}
const emptyBook = {
  readOnly: false,
  scrollable: false,
  mana: 5,
  manaLimit: 10,
  page: 0,
  pages: 1,
  school: -1,
  inCombat: false,
  combatSpells: false,
  spells: [],
}
const arrow = {
  id: 15,
  name: 'Magic Arrow',
  cost: 5,
  level: 1,
  enabled: true,
  description: 'Combat spell preview',
}
const shortSpell = {
  id: 53,
  name: 'Haste',
  cost: 6,
  level: 1,
  enabled: true,
  description: 'Increases speed.',
  target: 'ally',
}
const battleBook = {
  ...emptyBook,
  combatSpells: true,
  inCombat: true,
  heroSpellPower: { original: 17, effective: 7, interference: true },
  spells: [
    {
      id: 17,
      name: 'Lightning Bolt',
      cost: 10,
      level: 2,
      enabled: true,
      description:
        'Causes a bolt of lightning to strike the selected enemy unit.',
      target: 'enemy',
    },
    {
      id: 19,
      name: 'Chain Lightning',
      cost: 24,
      level: 4,
      enabled: true,
      description: 'Lightning jumps between targets.',
      target: 'enemy',
    },
    {
      id: 38,
      name: 'Resurrection',
      cost: 20,
      level: 4,
      enabled: true,
      description: 'Restores lost creatures.',
      target: 'ally',
    },
    shortSpell,
  ],
}
if (output) mkdirSync(output, { recursive: true })

function createJourney(page, bridge) {
  const dialog = page.getByRole('dialog', { name: 'Spellbook' })
  return {
    page,
    bridge,
    dialog,
    close: dialog.getByRole('button', { name: 'Close' }),
    adventure: dialog.getByRole('tab', { name: 'Adventure spells' }),
    combat: dialog.getByRole('tab', { name: 'Combat spells' }),
    view: dialog.getByRole('button', { name: /^View spell/ }),
    power: dialog.getByText(/^Power /),
    showBook: (spellbook) =>
      bridge.replace({ ...hero, mode: 'spellbook', spellbook }),
  }
}

async function expectReachable(control, size, message) {
  await eventually(
    () => control.boundingBox(),
    (box) =>
      box.width >= 44 &&
      box.height >= 44 &&
      box.x >= 0 &&
      box.y >= 0 &&
      box.x + box.width <= size.width + 1 &&
      box.y + box.height <= size.height + 1,
    message + ' remains accessible ' + JSON.stringify(size),
  )
}

async function openBook({
  page,
  bridge,
  adventure,
  combat,
  view,
  close,
  showBook,
}) {
  await bridge.replace(hero)
  await page.getByRole('button', { name: 'Spellbook: Spell Book' }).tap()
  await bridge.lastCommand([62, 17])
  await showBook(emptyBook)
  await combat.tap()
  await bridge.lastCommand([70, 1])
  await showBook({ ...emptyBook, combatSpells: true, spells: [arrow] })
  await view.waitFor()
  for (const size of bookSizes) {
    await page.setViewportSize(size)
    for (const [message, control] of Object.entries({
      close,
      adventure,
      combat,
      view,
    }))
      await expectReachable(control, size, message)
  }
}

async function expectWholeWords({ dialog }, name, size) {
  const height = async ({ name: spell, cost }) => {
    const row = dialog.getByRole('button', { name: `${spell} ${cost} mana` })
    return (await row.getByText(spell, { exact: true }).boundingBox()).height
  }
  const line = await height(shortSpell)
  for (const spell of battleBook.spells) {
    const lines = spell.name.split(' ').length
    const title = await height(spell)
    assert(
      title <= line * lines + 1,
      `${name} readable spell words ${JSON.stringify({ size, spell: spell.name, title, line })}`,
    )
  }
}

async function checkBattleBook(journey, name) {
  const { page, dialog, power, showBook } = journey
  for (const size of battleSizes) {
    await page.setViewportSize(size)
    await showBook(battleBook)
    await eventually(
      () => dialog.boundingBox(),
      (box) => box.width <= size.width + 1,
      'The book fits ' + JSON.stringify(size),
    )
    assert.match(await power.textContent(), /17 → 7/)
    assertInside(
      await power.boundingBox(),
      { x: 0, y: 0, ...size },
      'Effective power stays on screen',
    )
    await expectWholeWords(journey, name, size)
    if (output)
      await page.screenshot({
        path: path.join(output, `${name}-${size.width}x${size.height}.png`),
      })
    const kept = [
      power,
      ...(await dialog.getByRole('button', { disabled: false }).all()),
    ]
    const read = () => Promise.all(kept.map((part) => elementReference(part)))
    const references = await read()
    for (let update = 0; update < 30; update += 1) await showBook(battleBook)
    assert.deepEqual(
      await read(),
      references,
      'Repeated states keep every node mounted',
    )
  }
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: battleSizes[1],
    hasTouch: true,
    storageState: savedLanguage('en'),
  })
  const bridge = await openEngineBridge(page)
  const journey = createJourney(page, bridge)
  await openBook(journey)
  await checkBattleBook(journey, name)
  await journey.showBook({
    ...battleBook,
    heroSpellPower: { ...battleBook.heroSpellPower, effective: 17 },
  })
  assert.equal(await journey.power.count(), 0)
  await journey.showBook({ ...battleBook, inCombat: false })
  await journey.adventure.tap()
  await bridge.lastCommand([70, 0])
  await journey.close.tap()
  await bridge.lastCommand([0])
  await bridge.replace(hero)
  await page.getByRole('dialog', { name: 'Hero equipment' }).waitFor()
  assert.deepEqual(bridge.errors, [])
  console.log(
    'PASS',
    name,
    'one-tap book opening, adventure/combat lists and return to equipment',
  )
})
