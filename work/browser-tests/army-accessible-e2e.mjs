import assert from 'node:assert/strict'
import {
  assertInside,
  boxesOverlap,
  eventually,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import { restingBox } from './touch-gestures.mjs'

const sizes = [
  { width: 430, height: 873 },
  { width: 932, height: 430 },
  { width: 568, height: 320 },
  { width: 390, height: 844 },
]
const names = [
  'Vermin',
  'Winged Magog',
  'Astral Cerberus',
  'Gog',
  'Sharp-Horned Demon',
  'Pit Master',
  'Arch Devil',
]
const slots = names.map((name, index) => ({
  id: index + 1,
  name,
  count: name === 'Arch Devil' ? 1 : 12,
}))
const town = {
  mode: 'town',
  turn: true,
  resources: [],
  buildings: [],
  townCreatures: [],
  townName: 'Town',
  townFaction: 'core:inferno',
  armies: [
    { id: 1, name: 'Garrison', slots },
    { id: 2, name: 'Hero', needsLastStack: true, slots },
  ],
}

function armySheet(page) {
  const slot = (army, index) =>
    page
      .getByRole('region', { name: army, exact: true })
      .getByRole('button', { name: new RegExp(`^${army}, slot ${index} :`) })
  return {
    slot,
    split: page.getByRole('checkbox', { name: 'Split' }),
    amount: page.getByRole('spinbutton', { name: /creatures to split/ }),
    more: page
      .getByRole('dialog')
      .getByRole('button', { name: 'More', exact: true }),
    transfers: page.getByRole('button', { name: /^Transfer all: / }),
    close: page.getByRole('button', { name: 'Close', exact: true }),
  }
}

async function openArmies(page) {
  const label = /Armies$/
  const direct = page.getByRole('button', { name: label })
  const entry = page.getByRole('menuitem', { name: label })
  if (await direct.isVisible()) await direct.tap()
  else {
    await page.getByRole('button', { name: 'More' }).tap()
    await entry.tap()
  }
  await armySheet(page).slot('Garrison', 1).waitFor()
}

async function checkLayout(bridge, sheet, size, context) {
  const screen = { x: 0, y: 0, ...size }
  await restingBox(sheet.slot('Garrison', 1), bridge)
  const split = await visibleBox(sheet.split, 'The split control is visible')
  const amount = await visibleBox(sheet.amount, 'The amount is visible')
  for (const box of [split, amount])
    assertInside(box, screen, context + ' split outside the screen')
  const controls = await sheet.transfers.all()
  assert.equal(controls.length, 2)
  for (const army of ['Garrison', 'Hero'])
    for (let index = 1; index <= names.length; index += 1)
      controls.push(sheet.slot(army, index))
  for (const control of controls) {
    await control.scrollIntoViewIfNeeded()
    const box = await visibleBox(control, 'The control is visible')
    assertInside(box, screen, context + ' control out of reach')
    assert(!boxesOverlap(box, split), context + ' split covers a troop')
  }
}

async function readDetails(page, bridge, sheet) {
  const first = sheet.slot('Garrison', 1)
  await bridge.replace({ ...town, mode: 'creature', creatureUnit: slots[0] })
  await page.getByRole('heading', { name: 'Vermin' }).waitFor()
  assert(await first.isHidden(), 'The sheet closes when Details appear')
  await sheet.close.tap()
  await bridge.replace(town)
  await first.waitFor()
}

async function checkSplit(page, bridge, sheet) {
  const label = await visibleBox(page.getByText('Split', { exact: true }), '')
  assert(await sheet.split.isDisabled())
  await page.touchscreen.tap(label.right - 4, label.y + label.height / 2)
  await bridge.settle()
  assert(!(await sheet.split.isChecked()), 'No split before choosing a troop')
  await sheet.slot('Garrison', 1).tap()
  await eventually(() => sheet.split.isEnabled(), Boolean, 'Split is offered')
  await page.getByText('Split', { exact: true }).tap()
  assert(await sheet.split.isChecked(), 'The troop stays chosen while split')
  assert(await sheet.amount.isEnabled())
  await bridge.clear()
  await sheet.slot('Garrison', 1).tap()
  await bridge.lastCommand([41, 1, 0])
  assert.equal(bridge.commands(41).length, 1, 'A second tap opens Details')
  await readDetails(page, bridge, sheet)
}

async function checkSingleCreature(page, sheet) {
  assert(await sheet.split.isDisabled(), 'Reopening clears the choice')
  assert(!(await sheet.split.isChecked()), 'Reopening clears split')
  await sheet.slot('Garrison', names.length).tap()
  await page.getByText('Arch Devil × 1 ·').waitFor()
  assert(await sheet.split.isDisabled(), 'One creature cannot be split')
}

async function checkTransfer(page, bridge, sheet) {
  await openArmies(page)
  await sheet.transfers.first().tap()
  await bridge.lastCommand([58, 2, 1])
  assert.equal(await page.getByRole('dialog').count(), 1)
  assert(await sheet.slot('Hero', 1).isVisible())
  await sheet.close.tap()
}

async function checkDetails(page, bridge, sheet, size) {
  await page.setViewportSize(size)
  await bridge.replace(town)
  await openArmies(page)
  await sheet.slot('Garrison', 1).tap()
  await sheet.more.tap()
  await page.getByRole('menuitem', { name: 'Details' }).tap()
  await bridge.lastCommand([41, 1, 0])
  const first = sheet.slot('Garrison', 1)
  assert(await first.isVisible(), 'The sheet stays after tapping Details')
  await bridge.replace(town)
  await bridge.settle()
  assert(await first.isVisible(), 'A stale frame cannot replace the sheet')
  await readDetails(page, bridge, sheet)
  await sheet.close.tap()
}

await forEachBrowser(async ({ name, browser }) => {
  const page = await browser.newPage({
    viewport: sizes[0],
    hasTouch: true,
    storageState: savedLanguage('en'),
  })
  const bridge = await openEngineBridge(page)
  const sheet = armySheet(page)
  await bridge.replace(town)
  for (const size of sizes) {
    await page.setViewportSize(size)
    await bridge.settle()
    await openArmies(page)
    await checkLayout(
      bridge,
      sheet,
      size,
      `${name} ${size.width}x${size.height}`,
    )
    await checkSplit(page, bridge, sheet)
    await sheet.close.tap()
    await openArmies(page)
    await checkSingleCreature(page, sheet)
    await sheet.close.tap()
  }
  await checkTransfer(page, bridge, sheet)
  for (const size of [
    { width: 390, height: 844 },
    { width: 844, height: 390 },
  ])
    await checkDetails(page, bridge, sheet, size)
  assert.deepEqual(bridge.errors, [])
  console.log('PASS', name, 'army sheet, split, bulk transfer and Details')
})
