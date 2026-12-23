import assert from 'node:assert/strict'
import {
  assertInside,
  boxesOverlap,
  forEachBrowser,
  openEngineBridge,
  savedLanguage,
  visibleBox,
} from './engine-bridge-fixture.mjs'
import { play, townLists } from './refinement-states.mjs'

const viewports = [
  { width: 844, height: 340 },
  { width: 568, height: 320 },
  { width: 1024, height: 768 },
  { width: 390, height: 740 },
]
const isLandscape = (size) => size.width > size.height
const screenFrame = (size) => ({ x: 0, y: 0, ...size })

async function checkControl(control, size, message) {
  await control.scrollIntoViewIfNeeded()
  const box = await visibleBox(control, message)
  assertInside(box, screenFrame(size), message)
  assert(box.width >= 43 && box.height >= 43, 'Touch size ' + message)
  if (await control.isEnabled()) await control.tap({ trial: true })
  return box
}

function controls(page) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const bar = page.getByRole('navigation', { name: 'Game actions' })
  const choose = async (name) => {
    await bar.getByRole('button', { name: 'More actions' }).tap()
    await page.getByRole('menuitem', { name, exact: true }).tap()
  }
  return { button, bar, choose, dialog: page.getByRole('dialog') }
}

async function checkMap({ page, bridge, size, label }) {
  await bridge.replace(play.map)
  const scene = page.getByLabel('Touch game scene')
  const overview = page.getByRole('group', { name: /^Map overview/ })
  if (!isLandscape(size)) return
  const map = await visibleBox(scene, label)
  assert(map.y <= 1 && map.height >= size.height - 1, 'Full map ' + label)
  const small = await visibleBox(overview, label)
  assertInside(small, screenFrame(size), 'The overview is whole ' + label)
  assert(small.width >= 100 && small.height >= 64, 'Useful overview ' + label)
  assert(!boxesOverlap(small, map), 'The overview leaves the map free ' + label)
}

async function checkTownMenu({ page, bridge, size, label, bar }) {
  await bridge.replace(play.town)
  await bar.getByRole('button', { name: 'More actions' }).tap()
  const names = ['Recruitment hall', 'Recruit heroes']
  const pictures = []
  for (const name of names) {
    const entry = page.getByRole('menuitem', { name, exact: true })
    await checkControl(entry, size, name + label)
    const picture = entry.getByRole('presentation', { includeHidden: true })
    pictures.push(await picture.first().getAttribute('src'))
  }
  assert(pictures.every(Boolean), 'Both entries have a picture ' + label)
  assert.notEqual(pictures[0], pictures[1], 'The pictures differ ' + label)
  await page.keyboard.press('Escape')
  await page.getByRole('menu').waitFor({ state: 'detached' })
}

async function checkArmies({ bridge, size, label, choose, dialog }) {
  await bridge.replace(play.town)
  await choose('Armies')
  const slots = dialog.getByRole('button', { name: /, slot \d/ })
  await slots.first().waitFor()
  assert.equal(await slots.count(), 14, 'Two armies of seven ' + label)
  const first = slots.first()
  await first.tap()
  assert.equal(await first.getAttribute('aria-pressed'), 'true', label)
  for (const control of await slots.all())
    await checkControl(control, size, 'Troop slot ' + label)
  for (const name of [/^Transfer all: Visitor/, /^Transfer all: Garrison/])
    await checkControl(dialog.getByRole('button', { name }), size, name + label)
  for (const name of ['More', 'Close', 'Back']) {
    const control = dialog.getByRole('button', { name, exact: true })
    await checkControl(control, size, name + label)
  }
  await dialog.getByRole('button', { name: 'Back', exact: true }).tap()
  await dialog.waitFor({ state: 'detached' })
}

async function checkBuildings({ bridge, size, label, button, dialog }) {
  await bridge.replace(play.town)
  await button('Build').tap()
  const panel = await visibleBox(dialog, label)
  if (isLandscape(size))
    assert(
      panel.width >= size.width - 1 && panel.height >= size.height - 1,
      'Buildings fill the screen ' + label,
    )
  const hall = dialog.getByRole('button', { name: /Town Hall/ })
  await checkControl(hall, size, 'Town Hall ' + label)
  await dialog.getByRole('button', { name: 'Close', exact: true }).tap()
  await dialog.waitFor({ state: 'detached' })
}

async function checkRecruit({ page, bridge, size, label, button }) {
  await bridge.replace(play.recruit)
  const forms = page.getByRole('group', { name: 'Creatures and evolutions' })
  await forms.waitFor()
  assert.equal(await forms.getByRole('button').count(), 3, label)
  for (const form of await forms.getByRole('button').all())
    await checkControl(form, size, 'Evolution ' + label)
  for (const name of ['Recruit', 'All', 'Back'])
    await checkControl(button(name), size, name + label)
  if (!isLandscape(size)) return
  const art = page.getByLabel('Animated Hobgoblin Overlord')
  const { height } = await visibleBox(art, label)
  assert(
    height >= size.height - 12,
    `Artwork fills the pane ${height} ${label}`,
  )
}

async function checkBlacksmith({ bridge, size, label, dialog }) {
  await bridge.replace(play.blacksmith)
  for (const name of ['Buy Ballista', 'Close']) {
    const control = dialog.getByRole('button', { name, exact: true })
    await checkControl(control, size, name + label)
  }
}

async function checkGuild({ page, bridge, label }) {
  await bridge.replace(play.guild)
  await page.getByRole('combobox', { name: 'Spell level' }).tap()
  const levels = page.getByRole('option')
  await levels.first().waitFor()
  assert.deepEqual(
    await levels.allInnerTexts(),
    ['Level 1', 'Level 2', 'Level 3', 'Level 4'],
    'A guild without a fifth floor never offers it ' + label,
  )
  await page.keyboard.press('Escape')
  await page.getByRole('listbox').waitFor({ state: 'detached' })
}

async function checkWeekly({ page, bridge, size, label, dialog }) {
  await bridge.replace({ ...play.map, towns: townLists })
  await page.getByRole('button', { name: /Recruits in 7 days$/ }).tap()
  const choice = dialog.getByRole('combobox', { name: 'Town' })
  await checkControl(choice, size, 'Town choice ' + label)
  assert.equal(await choice.innerText(), 'Castellatus')
  await dialog.getByRole('cell', { name: '+15', exact: true }).waitFor()
  await choice.tap()
  assert.equal(await page.getByRole('option').count(), 2, label)
  await page.getByRole('option', { name: 'Stone Keep' }).tap()
  await dialog.getByRole('cell', { name: '+9', exact: true }).waitFor()
  assert.equal(await dialog.getByRole('cell', { name: '+15' }).count(), 0)
  await dialog.getByRole('button', { name: 'Close', exact: true }).tap()
  await dialog.waitFor({ state: 'detached' })
}

async function checkPlacement({ page, bridge, size, label, bar }) {
  await bridge.replace(play.tactics)
  const boxes = []
  for (const name of [/Place$/, /Fight$/, 'More actions'])
    boxes.push(
      await checkControl(bar.getByRole('button', { name }), size, name + label),
    )
  for (const box of boxes)
    assert(Math.abs(box.y - boxes[0].y) < 1, 'One placement row ' + label)
  await bar.getByRole('button', { name: 'More actions' }).tap()
  for (const name of ['Army', 'Next'])
    await checkControl(page.getByRole('menuitem', { name }), size, name + label)
  await page.keyboard.press('Escape')
  await page.getByRole('menu').waitFor({ state: 'detached' })
}

async function checkTargets(journey) {
  const { page, bridge, size, label, bar, button, choose } = journey
  await bridge.replace(play.commander)
  await button('View details: Hobgoblin Overlord').waitFor()
  const dock = await visibleBox(bar, label)
  for (const name of ['Attack', 'Defense', 'Damage', 'Speed']) {
    const stat = await visibleBox(page.getByTitle(name, { exact: true }), name)
    assertInside(stat, screenFrame(size), name + label)
    assert(!boxesOverlap(stat, dock), `${name} clears the actions ${label}`)
  }
  await choose('Targets')
  const attack = bar.getByRole('button', { name: /^Attack · 1\./ })
  for (const control of [
    ...['Enemies', 'Allies', 'Back', 'Choose target'].map(button),
    attack,
  ])
    await checkControl(control, size, 'Target choice ' + label)
  const field = await visibleBox(
    isLandscape(size)
      ? page.getByLabel(/^Active creature/)
      : page.getByRole('region', { name: 'Strategic battle view' }),
    label,
  )
  assert(field.width > 100 && field.height > 100, 'Useful field ' + label)
  const panel = await visibleBox(bar, label)
  assert(!boxesOverlap(field, panel), 'Targets leave the field free ' + label)
}

const checks = [
  checkMap,
  checkTownMenu,
  checkArmies,
  checkBuildings,
  checkRecruit,
  checkBlacksmith,
  checkGuild,
  checkWeekly,
  checkPlacement,
  checkTargets,
]

await forEachBrowser(async ({ name, browser }) => {
  for (const size of viewports) {
    const page = await browser.newPage({
      viewport: size,
      hasTouch: true,
      storageState: savedLanguage('en'),
    })
    const bridge = await openEngineBridge(page)
    const label = ` ${name} ${size.width}x${size.height}`
    const journey = { page, bridge, size, label, ...controls(page) }
    for (const check of checks) await check(journey)
    assert.deepEqual(bridge.errors, [])
    await page.close()
  }
  console.log('PASS', name, checks.length, 'screens stay usable')
})
