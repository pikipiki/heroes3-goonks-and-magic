import assert from 'node:assert/strict'
import {
  assertInside,
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
} from './engine-bridge-fixture.mjs'

const portrait = { width: 390, height: 844 }
const sizes = [
  portrait,
  { width: 844, height: 390 },
  { width: 568, height: 320 },
  { width: 320, height: 740 },
  portrait,
]
const resources = [20, 20, 20, 20, 20, 20, 118300, 100]
const leader = {
  index: 0,
  name: 'Ax sis <test>',
  movement: 179,
  movementLimit: 1630,
  mana: 0,
  manaLimit: 10,
}
const gunnar = { index: 1, name: 'Gunnar', movement: 0 }
const solmyr = { index: 2, name: 'Solmyr', movement: 1630 }
const adventure = {
  mode: 'map',
  turn: true,
  heroName: leader.name,
  movement: leader.movement,
  heroMana: 0,
  heroManaLimit: 10,
  heroes: [leader, gunnar, solmyr],
  armies: [],
  towns: [],
  resources,
  day: 16,
}
const unit = { id: 98, name: 'Gnoll', count: 12 }
const views = [
  { mode: 'town', townName: 'Goonkbourg', buildings: [] },
  {
    mode: 'fort',
    turn: true,
    armies: [],
    buildings: [],
    fortRows: [],
    fortFamilies: [],
  },
  { mode: 'recruit', recruitUnit: unit, recruits: [] },
  { mode: 'creature', creatureUnit: unit },
  { mode: 'dialog', dialogKind: 'tavern' },
  {
    mode: 'spellbook',
    spellbook: {
      readOnly: false,
      page: 0,
      pages: 1,
      school: -1,
      mana: 10,
      manaLimit: 20,
      inCombat: false,
      combatSpells: false,
      scrollable: false,
      spells: [],
    },
  },
]
const right = (box) => box.x + box.width
const bottom = (box) => box.y + box.height

function controls(page) {
  const button = (name) => page.getByRole('button', { name })
  const strip = page.getByRole('region', {
    name: /remaining movement and mana|Déplacements et magie restants/,
  })
  return {
    button,
    heroes: strip.getByRole('listitem'),
    menu: button('Game menu'),
    treasury: page.getByRole('list', { name: 'Kingdom resources' }),
    calendar: button(/2D 3W 1M|Day 2 · Week 3 · Month 1/),
  }
}

async function checkResources(treasury, frame, message) {
  const items = treasury.getByRole('listitem')
  assert.equal(await items.count(), resources.length, message)
  for (const item of await items.all())
    assertInside(await item.boundingBox(), frame, message)
}

async function checkHeader({ page, menu, treasury, calendar }, size, view) {
  const label = JSON.stringify({ size, view })
  const viewport = { x: 0, y: 0, ...size }
  const [menuBox, treasuryBox, date] = await Promise.all(
    [menu, treasury, calendar].map((part) => part.boundingBox()),
  )
  for (const box of [menuBox, treasuryBox, date])
    assertInside(box, viewport, 'The header stays on screen ' + label)
  assert(treasuryBox.x >= right(menuBox), 'Resources follow the menu ' + label)
  assert(
    treasuryBox.y >= menuBox.y - 1 &&
      bottom(treasuryBox) <= bottom(menuBox) + 1,
    'Resources share the menu row ' + label,
  )
  await checkResources(treasury, treasuryBox, 'Every resource fits ' + label)
  assert(await calendar.getByText('2D 3W 1M', { exact: true }).isVisible())
  assert(await calendar.getByText('Recruits', { exact: true }).isVisible())
  assert(await calendar.getByText('6d', { exact: true }).isVisible())
  if (size.width < size.height) {
    assert(date.x >= right(treasuryBox), 'The date ends the row ' + label)
    assert.equal(date.y, menuBox.y, 'The date shares the menu row ' + label)
  } else assert(date.y >= bottom(menuBox), 'The date is below ' + label)
  const scene = page.getByLabel('Touch game scene')
  if (view !== 'map') return
  const map = await scene.boundingBox()
  if (size.width < size.height)
    assert(Math.abs(map.y - bottom(menuBox) - 4) <= 1, 'Map below header')
  else {
    assert(Math.abs(map.y) < 1 && map.height >= size.height - 2, label)
    assert(right(map) <= menuBox.x, 'The rail stays beside the map ' + label)
  }
}

async function checkHeroes({ page, bridge, button, heroes }, size) {
  assert.equal(await heroes.count(), 3)
  const current = heroes.first().getByRole('button')
  assert.equal(await current.getAttribute('aria-pressed'), 'true')
  assert(await current.getByText(leader.name, { exact: true }).isVisible())
  assert(await current.getByText('Mana 0/10', { exact: true }).isVisible())
  assert(await current.getByText('179 MP', { exact: true }).isVisible())
  assert.equal(await page.getByText('Mana 0/10').count(), 1)
  assert.equal(await button('Save').count(), 0)
  assert.match(await heroes.nth(1).innerText(), /Gunnar\s*0 MP/)
  const actions =
    size.width < size.height
      ? ['Move', 'Troops', 'Towns', 'End turn']
      : ['Move', 'End turn', 'More actions']
  for (const name of actions) {
    const box = await button(name).boundingBox()
    assert(box.width >= 44 && box.height >= 44, name + ' keeps a touch size')
    assertInside(box, { x: 0, y: 0, ...size }, name + ' stays on screen')
  }
  await heroes.nth(1).getByRole('button').tap()
  await bridge.lastCommand([4, 1])
  await button('End turn').tap()
  await bridge.lastCommand([3])
  assert.equal(await page.getByRole('dialog').count(), 0)
}

const position = async (item) => (await item.boundingBox()).x

async function scrollHeroes({ bridge, button, heroes }) {
  const next = button('More heroes')
  const previous = button('Previous heroes')
  const crowd = Array.from({ length: 12 }, (unused, index) => ({
    index,
    name: 'Hero ' + index,
    movement: 1000 - index * 100,
  }))
  await bridge.replace({ mode: 'menu' })
  await bridge.replace({ ...adventure, heroes: crowd })
  await next.waitFor()
  assert(await previous.isDisabled())
  const start = await position(heroes.first())
  const sent = bridge.commands().length
  await next.tap()
  await eventually(() => previous.isEnabled(), Boolean, 'Back is possible')
  let settled = await position(heroes.first())
  await eventually(
    async () => {
      const before = settled
      await bridge.settle()
      settled = await position(heroes.first())
      return settled < start && settled === before
    },
    Boolean,
    'The strip finishes its scroll',
  )
  assert.equal(bridge.commands().length, sent, 'Scrolling selects no hero')
  const neighbour = await position(heroes.nth(1))
  const moved = { ...crowd[0], movement: crowd[0].movement - 1 }
  await bridge.patch({ heroes: [moved, ...crowd.slice(1)] })
  const rows = (await heroes.allInnerTexts()).map(
    (text) => text.match(/Hero \d+/)[0],
  )
  assert.deepEqual(
    rows,
    crowd.map((hero) => hero.name),
    'Each hero keeps one row',
  )
  for (const frame of ['at once', 'later']) {
    const shift = (await position(heroes.nth(1))) - neighbour
    assert(Math.abs(shift) < 2, `Live state moves no hero ${frame}: ${shift}`)
    await bridge.settle()
  }
}

async function updateHeroes({ bridge, button, heroes }) {
  await bridge.patch({ heroes: [leader] })
  await button('More heroes').waitFor({ state: 'hidden' })
  await bridge.patch({
    movement: 0,
    heroes: [{ ...leader, movement: 0 }, gunnar, solmyr],
  })
  await heroes.nth(2).waitFor()
  const labels = await heroes.allInnerTexts()
  assert.equal(labels.filter((text) => /\b0 MP/.test(text)).length, 2)
  assert.match(labels[0], /\b0 MP/)
}

async function checkViews(journey) {
  const { page, bridge } = journey
  for (const size of [
    { width: 320, height: 740 },
    { width: 360, height: 740 },
    { width: 374, height: 740 },
    { width: 568, height: 320 },
  ]) {
    await page.setViewportSize(size)
    for (const view of views) {
      await bridge.replace({ ...view, day: 16, turn: true, resources })
      const frame = { x: 0, y: 0, ...size }
      const dialog = page.getByRole('dialog')
      if (view.mode === 'town') await dialog.waitFor({ state: 'detached' })
      else await dialog.waitFor()
      if (view.mode === 'town' || size.width < size.height)
        await checkHeader(journey, size, view.mode)
      if (view.mode === 'town') {
        assert.equal(await journey.button('Build').count(), 1)
        continue
      }
      const surface = await dialog.boundingBox()
      assertInside(surface, frame, 'The view stays on screen')
      if (size.width < size.height) {
        const menu = await journey.menu.boundingBox()
        assert(surface.y >= bottom(menu), 'The view stays below the header')
      }
    }
  }
}

async function openTroops({ page, bridge, button }) {
  await bridge.replace(adventure)
  await page.setViewportSize(portrait)
  await button('Troops').tap()
  await bridge.lastCommand([55])
}

async function checkFrench(browser) {
  const context = await browser.newContext({
    storageState: savedLanguage('fr'),
    viewport: portrait,
  })
  const page = await context.newPage()
  const bridge = await openEngineBridge(page)
  const { heroes } = controls(page)
  await bridge.replace({
    ...adventure,
    heroes: [{ ...leader, movement: 0 }, gunnar, solmyr],
  })
  await heroes.first().waitFor()
  assert.match(await heroes.first().innerText(), /\b0 M\s*Magie 0\/10/)
  assert.deepEqual(bridge.errors, [])
  await context.close()
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({ viewport: portrait, hasTouch: true })
  const bridge = await openEngineBridge(page)
  const journey = { page, bridge, ...controls(page) }
  await bridge.replace(adventure)
  await journey.heroes.first().waitFor()
  for (const size of sizes) {
    await page.setViewportSize(size)
    await bridge.settle()
    await checkHeader(journey, size, 'map')
    await checkHeroes(journey, size)
  }
  await scrollHeroes(journey)
  await updateHeroes(journey)
  await openTroops(journey)
  await checkViews(journey)
  assert.deepEqual(bridge.errors, [])
  await checkFrench(browser)
  console.log('PASS', name, 'hero movement, header, scroll and every view')
})
