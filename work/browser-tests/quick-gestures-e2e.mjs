import assert from 'node:assert/strict'
import { fitNativeBattle } from '../../generated/web/battle-scene.mjs'
import { battleHex } from '../../generated/web/mobile-layout.mjs'
import {
  eventually,
  forEachBrowser,
  openEngineBridge,
} from './engine-bridge-fixture.mjs'

const portrait = { width: 390, height: 844 }
const landscape = { width: 844, height: 390 }
const orderLock = 600
const ally = {
  stackId: 1,
  x: 102,
  y: 196,
  name: 'Ally',
  enemy: false,
  count: 20,
}
const enemy = {
  stackId: 3,
  x: 718,
  y: 196,
  name: 'Enemy',
  enemy: true,
  count: 20,
  canShootAt: true,
}
const turn = {
  mode: 'battle',
  activeStack: 1,
  manualControl: true,
  activeUnit: { controlled: true },
}
const map = {
  mode: 'map',
  turn: true,
  heroId: 1,
  day: 1,
  heroName: 'Hero',
  resources: [],
  heroMovement: 100,
}
const orders = (bridge, code) =>
  bridge.commands(code).map((args) => args.slice(0, 3))

async function confirmTargets({ page, bridge }) {
  const navigation = page.getByRole('navigation', { name: 'Game actions' })
  for (const spell of [false, true]) {
    await page.clock.fastForward(orderLock)
    await bridge.clear()
    await bridge.replace({
      ...turn,
      round: 1,
      canAct: !spell,
      spellTargeting: spell,
      selectedSpell: 'Magic Arrow',
      battleUnits: [ally, enemy],
      battleCells: [ally, enemy].map((unit, index) => ({
        hex: index + 1,
        x: unit.x,
        y: unit.y,
        reachable: false,
        actionLabel: index ? 'Shoot' : '',
        spellTarget: index === 1,
      })),
    })
    await navigation.getByRole('button', { name: 'More actions' }).tap()
    await page.getByRole('menuitem', { name: 'Targets' }).tap()
    await navigation
      .getByRole('button', { name: spell ? /^Cast · 2\. / : /^Attack · 1\. / })
      .tap()
    await bridge.lastCommand([14, spell ? 3 : 4, 2])
    assert.equal(bridge.commands(14).length, 1)
  }
}

async function changeOption(page, name, checked) {
  await page.getByRole('button', { name: 'Game menu' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  await page.getByRole('checkbox', { name, exact: true }).setChecked(checked)
  await page.getByRole('button', { name: 'Close' }).click()
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
}

async function tapNativePoint(page, cell) {
  const battlefield = page.getByLabel(/^Active creature/)
  const box = await battlefield.boundingBox()
  const layout = fitNativeBattle(box.width, box.height, null, 'whole')
  const position = {
    x: layout.dx + (cell.x - layout.x) * layout.scale,
    y: layout.dy + (cell.y - layout.y) * layout.scale,
  }
  await battlefield.tap({ position })
}

async function confirmMovement({ page, bridge }) {
  await page.setViewportSize(landscape)
  await page.clock.fastForward(orderLock)
  await bridge.clear()
  const cell = {
    ...battleHex({ x: 400, y: 300 }),
    hex: 88,
    reachable: true,
    actionLabel: 'Move',
  }
  await bridge.replace({
    ...turn,
    round: 2,
    canAct: true,
    battleUnits: [ally],
    battleCells: [cell],
  })
  await tapNativePoint(page, cell)
  await eventually(
    () => bridge.pointers().length,
    (count) => count === 1,
    'The first tap previews the route',
  )
  await bridge.settle()
  assert.deepEqual(bridge.commands(14), [], 'First tap only previews movement')
  await page.clock.fastForward(orderLock)
  await tapNativePoint(page, cell)
  await bridge.lastCommand([14, 4, 88])
  assert.equal(bridge.commands(14).length, 1)
  await page.clock.fastForward(orderLock)
  await changeOption(page, 'One-click troop movement', true)
  await bridge.clear()
  await tapNativePoint(page, cell)
  await bridge.lastCommand([14, 4, 88])
  assert.equal(
    bridge.commands(14).length,
    1,
    'One-click option moves immediately to a reachable tile',
  )
  await changeOption(page, 'One-click troop movement', false)
}

async function previewRoute({ page, bridge }) {
  const previews = bridge.pointers().length
  await page.getByLabel('Touch game scene').tap()
  await eventually(
    () => bridge.pointers().length,
    (count) => count === previews + 1,
    'The map tap asks for a route',
  )
  await bridge.patch({ hasPath: true })
}

async function moveOnMap({ page, bridge }) {
  await page.setViewportSize(portrait)
  await bridge.clear()
  await bridge.replace({ ...map, hasPath: true })
  await previewRoute({ page, bridge })
  await bridge.lastCommand([2])
  assert.equal(bridge.commands(2).length, 1)
  await changeOption(page, 'One-click movement', false)
  const [{ localStorage }] = (await page.context().storageState()).origins
  assert.equal(
    localStorage.find((entry) => entry.name === 'heroes-goonk.map-two-clicks')
      ?.value,
    'true',
  )
  await bridge.clear()
  await bridge.patch({ hasPath: false })
  await previewRoute({ page, bridge })
  assert.deepEqual(
    bridge.commands(2),
    [],
    'First click only previews with the option enabled',
  )
  await page.getByLabel('Touch game scene').tap()
  await bridge.lastCommand([2])
  assert.equal(
    bridge.commands(2).length,
    1,
    'Second click confirms with no double-tap timer',
  )
}

async function followSelectedPath({ page, bridge }) {
  const navigation = page.getByRole('navigation', { name: 'Game actions' })
  const move = navigation.getByRole('button', { name: 'Move', exact: true })
  for (const size of [portrait, landscape]) {
    await page.setViewportSize(size)
    await bridge.clear()
    await move.tap({ trial: true })
    assert.equal(await move.count(), 1, 'Map has its Move button')
    const [box, rail] = [
      await move.boundingBox(),
      await navigation.boundingBox(),
    ]
    assert(
      box.x >= rail.x - 1 &&
        box.y >= rail.y - 1 &&
        box.x + box.width <= size.width + 1 &&
        box.y + box.height <= size.height + 1,
      'Move fits the action rail',
    )
    assert(
      size === portrait ? rail.y > size.height / 2 : rail.x > size.width / 2,
      'Action rail is below in portrait and right in landscape ' +
        JSON.stringify({ rail, size }),
    )
    await move.tap()
    await bridge.lastCommand([2])
    assert.equal(
      bridge.commands(2).length,
      1,
      'Move follows the selected path exactly once',
    )
  }
}

async function chooseSpellTarget({ page, bridge }) {
  await bridge.clear()
  await bridge.replace({
    mode: 'spellbook',
    heroId: 1,
    spellbook: {
      readOnly: false,
      inCombat: true,
      combatSpells: true,
      scrollable: true,
      mana: 30,
      manaLimit: 40,
      school: -1,
      page: 0,
      pages: 1,
      spells: [
        {
          id: 15,
          name: 'Magic Arrow',
          description: 'Deals damage.',
          cost: 5,
          level: 1,
          enabled: true,
          target: 'enemy',
        },
      ],
    },
  })
  await page.getByRole('button', { name: /Magic Arrow/ }).click()
  await page.getByRole('button', { name: /^Choose (a )?target/ }).click()
  await bridge.lastCommand([49, 15])
  assert.equal(bridge.commands(49).filter((args) => args[1] === 15).length, 1)
}

await forEachBrowser(async ({ name, browser }) => {
  const context = await browser.newContext({
    viewport: portrait,
    hasTouch: true,
  })
  const page = await context.newPage()
  await page.clock.install()
  const bridge = await openEngineBridge(page)
  const journey = { page, bridge }
  await confirmTargets(journey)
  await confirmMovement(journey)
  await moveOnMap(journey)
  await followSelectedPath(journey)
  await chooseSpellTarget(journey)
  await page.reload()
  await page.getByRole('button', { name: 'Game menu' }).click()
  await page.getByRole('button', { name: 'Settings' }).click()
  const option = page.getByRole('checkbox', {
    name: 'One-click movement',
    exact: true,
  })
  await option.waitFor()
  assert(!(await option.isChecked()), 'Map click option survives a reload')
  assert.deepEqual(bridge.errors, [])
  console.log(
    name +
      ': two-click battle movement and single-click map/attack/spell passed',
  )
})
