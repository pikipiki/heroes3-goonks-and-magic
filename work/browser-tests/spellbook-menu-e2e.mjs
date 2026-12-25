import assert from 'node:assert/strict'
import sharp from 'sharp'
import {
  assertInside,
  colourSpread,
  forEachBrowser,
  openEngineBridge,
} from './engine-bridge-fixture.mjs'

const portrait = { width: 390, height: 844 }
const sizes = [
  portrait,
  { width: 844, height: 390 },
  { width: 568, height: 320 },
  { width: 320, height: 740 },
]
const names = [
  'Magic Arrow',
  'Ice Bolt',
  'Lightning Bolt',
  'Implosion',
  'Chain Lightning',
  'Frost Ring',
]
const spells = names.map((name, index) => ({
  id: 15 + index,
  name,
  cost: 5,
  level: 1,
  enabled: true,
  description: 'A magical attack against the selected target.',
  target: 'enemy',
}))
const schools = [
  { label: 'All', id: -1 },
  { label: 'Air', id: 0 },
  { label: 'Earth', id: 2 },
  { label: 'Fire', id: 1 },
  { label: 'Water', id: 3 },
]
const openBook = {
  readOnly: false,
  inCombat: true,
  combatSpells: true,
  scrollable: true,
  mana: 30,
  manaLimit: 40,
  page: 0,
  pages: 2,
  school: -1,
  spells,
}
const hero = { heroId: 1, heroName: 'Xarfax', turn: true, day: 16 }
const icons = (part) => part.getByRole('presentation', { includeHidden: true })
const right = (box) => box.x + box.width
const bottom = (box) => box.y + box.height

function createJourney(page, bridge) {
  const sheet = page.getByRole('dialog', { name: 'Spellbook' })
  const list = sheet.getByLabel('Spells', { exact: true })
  const cast = sheet.getByRole('button', { name: /^Choose target/ })
  const showBook = (change = {}) =>
    bridge.replace({
      ...hero,
      mode: 'spellbook',
      heroMana: 30,
      spellbook: { ...openBook, ...change },
    })
  const battle = (heroMana) =>
    bridge.replace({
      ...hero,
      mode: 'battle',
      heroMana,
      canAct: true,
      round: 1,
    })
  return {
    page,
    bridge,
    sheet,
    list,
    cast,
    showBook,
    battle,
    tile: (name) => list.getByRole('button', { name }),
    detail: sheet.getByRole('article'),
    school: sheet.getByRole('combobox', { name: 'Magic school' }),
    reuse: sheet
      .getByRole('button', { name: /^(Reuse last spell|Magic Arrow|Ice Bolt)/ })
      .first(),
    castFrom: async (name, before, after) => {
      await list.getByRole('button', { name }).tap()
      await cast.tap()
      const spell = spells.find((entry) => entry.name === name)
      await bridge.lastCommand([49, spell.id])
      await battle(after)
      await sheet.waitFor({ state: 'hidden' })
      assert(after <= before)
    },
  }
}

async function checkTiles({ list }, size, label) {
  const tiles = await list.getByRole('button').all()
  assert.equal(tiles.length, spells.length)
  const boxes = await Promise.all(tiles.map((tile) => tile.boundingBox()))
  const columns = new Set(boxes.map((box) => Math.round(box.x))).size
  assert.equal(columns, size.width <= 360 ? 2 : 3, 'Columns ' + label)
  for (const [index, tile] of tiles.entries()) {
    const icon = icons(tile)
    const name = tile.getByText(names[index], { exact: true })
    const cost = tile.getByText('5 mana', { exact: true })
    const parts = []
    for (const part of [icon, name, cost]) {
      const box = await part.boundingBox()
      assertInside(box, boxes[index], names[index] + ' stays in its tile')
      parts.push(box)
    }
    assert(parts[0].height >= 34, 'The icon stays readable ' + label)
    assert(bottom(parts[0]) <= parts[1].y + 1, 'The icon is above the name')
    assert(bottom(parts[1]) <= parts[2].y + 1, 'The name is above the cost')
  }
  const picture = icons(list).first()
  assert((await colourSpread(picture)) > 10, 'The icon is painted ' + label)
}

async function checkLayout(journey, size) {
  const { page, bridge, sheet, list, cast, reuse, detail, school } = journey
  const label = JSON.stringify(size)
  const viewport = { x: 0, y: 0, ...size }
  await page.setViewportSize(size)
  await journey.showBook()
  await bridge.settle()
  await checkTiles(journey, size, label)
  await journey.tile('Magic Arrow').tap()
  const fixed = await cast.boundingBox()
  await bridge.clear()
  await journey.tile('Ice Bolt').tap()
  await detail.getByRole('heading', { name: 'Ice Bolt' }).waitFor()
  await bridge.settle()
  assert.deepEqual(bridge.commands(), [], 'Choosing a spell does not cast it')
  assert.equal(
    await journey.tile('Ice Bolt').getAttribute('aria-pressed'),
    'true',
  )
  assert.deepEqual(await cast.boundingBox(), fixed, 'Confirmation stays put')
  assert.equal(await detail.count(), 1)
  assert.equal(await sheet.getByText(spells[1].description).count(), 1)
  assert(await detail.getByText(/Enemy/).isVisible())
  for (const action of [cast, reuse]) {
    const box = await action.boundingBox()
    assertInside(box, viewport, 'The action stays on screen ' + label)
    assert(box.height >= 44, 'The action keeps a touch height ' + label)
  }
  const [grid, choice, card, last] = await Promise.all(
    [list, school, detail, reuse].map((part) => part.boundingBox()),
  )
  assert(bottom(choice) <= grid.y, 'The schools lead the spells ' + label)
  assert(last.y >= bottom(card), 'Reuse belongs to the actions ' + label)
  if (size.width > size.height)
    assert(card.x >= right(grid), 'Details use the right rail ' + label)
  else assert(card.y >= bottom(grid), 'Details follow the spells ' + label)
}

async function pageColour(locator) {
  const { data, info } = await sharp(await locator.screenshot())
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true })
  const middle = Math.floor(info.height / 2) * info.width
  const start = (middle + info.width - 12) * info.channels
  return [...data.subarray(start, start + 3)]
}

const distance = (first, second) =>
  Math.hypot(...first.map((value, index) => value - second[index]))

async function checkSchools({ page, bridge, detail, school, showBook }) {
  await page.setViewportSize(portrait)
  const colours = []
  for (const [index, { label, id: nativeId }] of schools.entries()) {
    await showBook({ school: schools[(index + 1) % schools.length].id })
    await bridge.clear()
    await school.tap()
    const options = page.getByRole('option')
    assert.equal(await options.count(), schools.length)
    await page.getByRole('option', { name: label, exact: true }).tap()
    await page.getByRole('listbox').waitFor({ state: 'detached' })
    await bridge.lastCommand([51, index])
    await showBook({ school: nativeId })
    await school.getByText(label, { exact: true }).waitFor()
    colours.push({ label, colour: await pageColour(detail) })
  }
  for (const [index, first] of colours.entries())
    for (const second of colours.slice(index + 1))
      assert(
        distance(first.colour, second.colour) > 6,
        'Each school has its own page: ' + JSON.stringify([first, second]),
      )
}

async function reuseAcrossPages(journey) {
  const { bridge, showBook, reuse, cast, detail } = journey
  await showBook()
  await journey.castFrom('Magic Arrow', 30, 30)
  await showBook()
  assert(await reuse.isDisabled(), 'A cancelled target does not count')
  await journey.castFrom('Magic Arrow', 30, 25)
  await showBook({ mana: 25, page: 1, spells: spells.slice(3) })
  await reuse.getByText('Magic Arrow', { exact: true }).waitFor()
  assert((await colourSpread(icons(reuse))) > 10)
  await reuse.tap()
  await bridge.lastCommand([50])
  await showBook({ mana: 25 })
  await bridge.lastCommand([49, 15])
  await journey.battle(25)
  const spent = spells.map((spell) => ({ ...spell, enabled: false }))
  await showBook({ mana: 2, spells: spent })
  assert(await reuse.isDisabled())
  await journey.tile('Ice Bolt').tap()
  await detail.getByRole('heading', { name: 'Ice Bolt' }).waitFor()
  assert(await cast.isDisabled())
  assert(await detail.getByText(/not enough|unavailable|cannot/i).isVisible())
}

async function reuseAcrossSchools(journey) {
  const { bridge, showBook, reuse } = journey
  await showBook({ mana: 20, school: 3, spells: [spells[1]] })
  await journey.castFrom('Ice Bolt', 20, 15)
  await showBook({ mana: 15, school: 2, spells: [spells[0]] })
  await reuse.getByText('Ice Bolt', { exact: true }).waitFor()
  await reuse.tap()
  await bridge.lastCommand([51, 4])
  await showBook({ mana: 15, school: 3, spells: [spells[1]] })
  await bridge.lastCommand([49, 16])
}

async function browseMenu({ page, battle }) {
  await battle(15)
  await page.getByRole('button', { name: 'Game menu' }).tap()
  const menu = page.getByRole('dialog')
  const title = (name) => menu.getByRole('heading', { name, level: 2 })
  const press = (name) => menu.getByRole('button', { name }).tap()
  await title('Heroes Goonk').waitFor()
  await press('Settings')
  await title('Settings').waitFor()
  assert.equal(await menu.getByRole('button', { name: /storage/i }).count(), 0)
  await press('Back')
  await title('Heroes Goonk').waitFor()
  await press(/storage/i)
  await title('Game storage').waitFor()
  await press('Where can I remove it in settings?')
  await title('Storage help').waitFor()
  await press('Back')
  await title('Game storage').waitFor()
  await press('Back')
  await title('Heroes Goonk').waitFor()
  await press('Close')
  await menu.waitFor({ state: 'hidden' })
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ viewport: portrait, hasTouch: true })
  const requested = []
  page.on('request', (request) => {
    if (/h3-theme\/spells\/[^/]+\.png/.test(request.url()))
      requested.push(request.url())
  })
  const bridge = await openEngineBridge(page)
  const journey = createJourney(page, bridge)
  for (const size of sizes) await checkLayout(journey, size)
  await checkSchools(journey)
  await reuseAcrossPages(journey)
  await reuseAcrossSchools(journey)
  await browseMenu(journey)
  assert.deepEqual(bridge.errors, [])
  assert.deepEqual(requested, [], 'No spell icon is fetched on its own')
  console.log('PASS', name, 'spell grid, schools, reuse and nested menu')
})
