import assert from 'node:assert/strict'
import {
  portrait,
  landscape,
  painted,
  gnoll,
  previewUnits,
  map,
  town,
  battle,
  spellbook,
} from './mobile-upgrade-states.mjs'
import {
  bottom,
  openSimulatedEngine,
  pixels,
  right,
  steady,
} from './simulated-engine.mjs'

const command = (number, ...values) => [
  'command',
  number,
  ...[...values, 0, 0, 0, 0, 0].slice(0, 5),
]
const actionsOf = (page) =>
  page.getByRole('navigation', { name: 'Game actions' })
const action = (page, name) => actionsOf(page).getByRole('button', { name })
const dialogOf = (page, name) => page.getByRole('dialog', { name, exact: true })

async function checkMap(engine) {
  const { page } = engine
  await page.getByRole('button', { name: 'New adventure' }).waitFor()
  await engine.send(map)
  await page.getByRole('button', { name: /Recruits in 7 days/u }).waitFor()
  await engine.expectCall(command(55), () => action(page, 'Troops').tap())
  const heroWindow = { id: 0, name: 'Hero', slots: [], backpack: [] }
  await engine.send({ mode: 'hero', heroWindow })
  const sheet = dialogOf(page, 'Hero equipment')
  const troop = sheet
    .getByRole('region', { name: 'Army' })
    .getByRole('button', { name: 'Gnoll × 12', exact: true })
  const picture = troop.getByRole('img', { name: 'Gnoll', exact: true })
  await picture.waitFor()
  const colours = await steady(engine, async () => {
    const { width, height, colourAt } = await pixels(picture)
    const seen = new Set()
    for (let row = 0; row < height; row += 1)
      for (let column = 0; column < width; column += 1)
        seen.add(colourAt(column, row).join())
    return seen.size
  })
  assert(colours > 200, `Troop portrait drawn, ${colours} colours`)
  await engine.expectCall(command(63), () =>
    sheet.getByRole('button', { name: 'Close', exact: true }).tap(),
  )
  await engine.send({ mode: 'map', heroWindow: null })
  await sheet.waitFor({ state: 'hidden' })
  await engine.expectCall(command(3), () => action(page, 'End turn').tap())
}

async function checkTown(engine) {
  const { page } = engine
  await engine.send(map)
  await engine.expectCall(command(5), () => action(page, 'Towns').tap())
  await engine.send(town)
  await action(page, 'Build').waitFor()
  assert.equal(await actionsOf(page).getByRole('button').count(), 3)
  await action(page, /More/u).tap()
  const menu = page.getByRole('menu', { name: 'More actions' })
  await menu.getByRole('menuitem', { name: 'Recruitment hall' }).waitFor()
  assert.equal(
    await menu.getByRole('menuitem', { name: /tier|level|gnoll/iu }).count(),
    0,
    'Recruitment opens the hall instead of one shortcut per level',
  )
  await page.keyboard.press('Escape')
  await menu.waitFor({ state: 'hidden' })
  await page.setViewportSize(landscape)
  const calendar = page.getByRole('button', { name: /Recruits in 7 days/u })
  const { play, rail, date, texts } = await steady(engine, async () => ({
    play: await page.getByRole('main').boundingBox(),
    rail: await actionsOf(page).boundingBox(),
    date: await calendar.boundingBox(),
    texts: [
      await calendar.getByText('Recruits', { exact: true }).boundingBox(),
      await calendar.getByText('1D 2W 1M').boundingBox(),
    ],
  }))
  const details = JSON.stringify({ play, rail, date, texts })
  assert(play.x <= 1 && play.height >= landscape.height - 2, details)
  assert(right(play) >= rail.x - 2, `No gap beside the town ${details}`)
  assert(Math.abs(right(rail) - landscape.width) <= 2, details)
  for (const text of texts)
    assert(
      text.x >= date.x && right(text) <= right(date),
      `Whole calendar ${details}`,
    )
}

async function checkBattle(engine) {
  const { page } = engine
  await page.setViewportSize(portrait)
  await engine.expectCall(command(15), () => engine.send(battle))
  const view = page.getByRole('button', { name: 'Change battle view' })
  const overview = page.getByRole('region', { name: 'Strategic battle view' })
  await overview.waitFor()
  const whole = await steady(engine, () => overview.boundingBox())
  const play = await page.getByRole('main').boundingBox()
  assert(
    Math.abs(whole.width - portrait.width) <= 2 &&
      bottom(whole) <= bottom(play) - 140,
    `Overview above the camera ${JSON.stringify({ whole, play })}`,
  )
  await engine.expectCall(['command', 95, 1, 0], () => view.tap())
  await overview.waitFor({ state: 'hidden' })
  await engine.expectCall(['command', 95, 0, 0], () => view.tap())
  await overview.waitFor()
  await page.setViewportSize(landscape)
  await overview.waitFor({ state: 'hidden' })
  await view.and(page.getByText('Zoom in')).tap()
  await view.and(page.getByText('Full view')).waitFor()
  const { width } = await view.boundingBox()
  assert(width >= 110, `Readable view button, ${width} px`)
  assert(await action(page, 'Move').isDisabled(), 'No move without a target')
  await action(page, /More/u).tap()
  await engine.expectCall(command(14), () =>
    page.getByRole('menuitem', { name: 'Magic', exact: true }).tap(),
  )
  await page.getByRole('menu').waitFor({ state: 'hidden' })
  assert.equal(await page.getByRole('dialog').count(), 0, 'Magic opens at once')
}

async function checkSpellbook(engine) {
  const { page } = engine
  await engine.send({ mode: 'spellbook', spellbook })
  const book = dialogOf(page, 'Spellbook')
  await book.waitFor()
  assert.equal(
    await page.getByRole('button', { name: 'Change battle view' }).count(),
    0,
  )
  const schools = book.getByRole('combobox', { name: 'Magic school' })
  await schools.tap()
  const options = page.getByRole('option')
  for (const name of ['All', 'Air', 'Earth', 'Fire', 'Water']) {
    const option = page.getByRole('option', { name, exact: true })
    await option.waitFor()
    const box = await steady(engine, () => option.boundingBox())
    assert(
      box.y >= 0 && bottom(box) <= landscape.height,
      `${name} on screen ${JSON.stringify(box)}`,
    )
  }
  assert.equal(await options.count(), 5)
  await page.keyboard.press('Escape')
  await options.first().waitFor({ state: 'hidden' })
  await book.getByRole('button', { name: /^Magic arrow/u }).tap()
  await engine.expectSilence('A tap shows the spell before casting')
  await engine.expectCall(command(49), () =>
    book.getByRole('button', { name: /Choose target/u }).tap(),
  )
}

async function checkRecruitAll(engine) {
  const { page } = engine
  const fortRows = [{ ...gnoll, level: 0, rank: 0, built: true }]
  await engine.expectCall(command(60, 0, 98), () =>
    engine.send({ mode: 'fort', spellbook: null, fortRows, previewUnits }),
  )
  await dialogOf(page, 'Creature overview')
    .getByRole('button', { name: 'Recruit all' })
    .tap()
  const confirmation = dialogOf(page, 'Recruit all creatures')
  await confirmation.waitFor()
  await engine.expectSilence('Nothing is bought before the confirmation')
  await engine.expectCall(command(53), () =>
    confirmation.getByRole('button', { name: 'Recruit all' }).tap(),
  )
}

async function checkCycles(engine) {
  const { page } = engine
  const recruit = {
    mode: 'recruit',
    recruitUnit: gnoll,
    recruitAmount: 2,
    recruitMaximum: 12,
    recruits: [{ ...gnoll, level: 0 }],
    previewUnits,
  }
  const amount = page.getByRole('spinbutton', { includeHidden: true })
  const animation = page.getByLabel(/^Animated /u)
  for (let cycle = 1; cycle <= 12; cycle += 1) {
    await engine.send(recruit)
    await animation.waitFor()
    assert.equal(await amount.count(), 1, `One quantity, cycle ${cycle}`)
    assert.equal(await animation.count(), 1, `One animation, cycle ${cycle}`)
    await engine.send(town)
    await action(page, 'Build').waitFor()
    assert.equal(await amount.count(), 0, `Quantity removed, cycle ${cycle}`)
    assert.equal(await animation.count(), 0, `Animation removed, ${cycle}`)
  }
}

async function checkMenu(engine) {
  const { page } = engine
  const open = (name) => page.getByRole('button', { name, exact: true }).tap()
  await open('Game menu')
  await open('Settings')
  await page.getByRole('combobox', { name: 'Language' }).tap()
  await page.getByRole('option', { name: 'French' }).tap()
  await dialogOf(page, 'Réglages').waitFor()
  await page.getByRole('combobox', { name: 'Langue' }).tap()
  await page.getByRole('option', { name: 'English' }).tap()
  await dialogOf(page, 'Settings').waitFor()
  await open('Close')
  await open('Game menu')
  await open('Game storage')
  await dialogOf(page, 'Game storage')
    .getByRole('button', { name: 'Back', exact: true })
    .tap()
  await open('New game')
  const confirm = dialogOf(page, 'New game').getByRole('button', {
    name: 'Return to main menu',
  })
  await confirm.waitFor()
  await engine.send(town)
  await confirm.tap({ trial: true })
  await open('Close')
  await page.getByRole('dialog').waitFor({ state: 'hidden' })
}

for (const kind of ['chromium', 'webkit']) {
  const engine = await openSimulatedEngine(kind, {
    viewport: portrait,
    scene: painted,
  })
  try {
    await checkMap(engine)
    await checkTown(engine)
    await checkBattle(engine)
    await checkSpellbook(engine)
    await checkRecruitAll(engine)
    await checkCycles(engine)
    await checkMenu(engine)
    await engine.finish()
    console.log(
      `PASS ${kind}: map, army, town, battle, spells, hall, 12 cycles and menu, ${engine.total()} ordered calls`,
    )
  } finally {
    await engine.close()
  }
}
