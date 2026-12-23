import assert from 'node:assert/strict'
import {
  action,
  actionsOf,
  castle,
  chooseMore,
  guard,
  hero,
  meetGuard,
  reachCommander,
  startAdventure,
} from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { bottom, pixels, right, steady } from './simulated-engine.mjs'

const landscape = { width: 844, height: 390 }
const portrait = { width: 390, height: 740 }
const gold = 6
const newBuildingRed = '255,69,61'
const changes = {
  goonkTown: castle,
  goonkHero: hero([
    ['pikeman', 20],
    ['archer', 10],
  ]),
  trainingGuard: guard(1),
}

const dialogOf = ({ page }, name) =>
  page.getByRole('dialog', { name, exact: true })
const inTown = ({ mode }) => mode === 'town'
const shows =
  (kind) =>
  ({ dialogKind }) =>
    dialogKind === kind

async function closeWithCross(game, dialog, label, accepted, left = dialog) {
  assert.equal(await dialog.getByRole('button', { name: 'Close' }).count(), 1)
  assert.equal(await dialog.getByRole('button', { name: 'Back' }).count(), 0)
  await dialog.getByRole('button', { name: 'Close', exact: true }).tap()
  await game.reach(label, accepted)
  await left.waitFor({ state: 'hidden' })
}

async function checkForecast(game) {
  const { page } = game
  await page.getByRole('button', { name: /Recruits in 7 days$/u }).tap()
  const forecast = dialogOf(game, 'Weekly recruits')
  const pikemen = forecast.getByRole('row', { name: /^Pikeman/u })
  await pikemen.getByRole('cell', { name: '+14', exact: true }).waitFor()
  assert.equal(game.state().mode, 'map', 'The forecast stays on the map')
  await closeWithCross(game, forecast, 'The map', ({ mode }) => mode === 'map')
}

async function readPortrait(game, area) {
  const { width, height, colourAt } = await pixels(game.page, { clip: area })
  const frame = []
  for (let row = 0; row < height; row += 4)
    for (let column = 0; column < width; column += 4)
      frame.push(colourAt(column, row))
  const share = (accepted) => frame.filter(accepted).length / frame.length
  return {
    meadow: share(
      ([red, green, blue]) => green > red + 10 && green > blue + 10,
    ),
    uniform: share(
      ([red, green, blue]) => blue > red + 40 && blue > green + 40,
    ),
    frame: frame.join(' '),
  }
}

async function checkCreature(game) {
  const { page } = game
  await chooseMore(page, 'Towns')
  await game.reach('The town', inTown)
  await chooseMore(page, 'Recruitment hall')
  await game.reach('The hall', ({ mode }) => mode === 'fort')
  const view = dialogOf(game, 'Creature overview')
  await view.getByRole('heading', { name: 'Recruitment hall' }).waitFor()
  const [stock, menu] = await steady(game, () =>
    Promise.all([
      view.getByText('14 available', { exact: true }).boundingBox(),
      view.getByRole('button', { name: 'Menu', exact: true }).boundingBox(),
    ]),
  )
  assert(
    right(stock) <= menu.x || bottom(menu) <= stock.y,
    `The stock stays readable ${JSON.stringify({ stock, menu })}`,
  )
  await view.getByRole('button', { name: 'Details', exact: true }).tap()
  await game.reach('The creature', ({ mode }) => mode === 'creature')
  const title = view.getByRole('heading', { name: 'Pikeman', level: 2 })
  await title.waitFor()
  const [panel, facts] = await steady(game, () =>
    Promise.all([
      view.boundingBox(),
      view.getByText('ATK', { exact: true }).boundingBox(),
    ]),
  )
  const area = {
    x: panel.x + 24,
    y: panel.y + 24,
    width: facts.x - panel.x - 64,
    height: panel.height - 48,
  }
  assert(area.width > 200, `A large portrait ${JSON.stringify(area)}`)
  const frames = new Set()
  for (let reading = 1; reading <= 24; reading += 1) {
    const { meadow, uniform, frame } = await readPortrait(game, area)
    assert(
      meadow > 0.05 && uniform > 0.01,
      `Portrait ${reading} is empty ${JSON.stringify({ meadow, uniform })}`,
    )
    frames.add(frame)
  }
  assert(frames.size > 1, 'The portrait is animated')
  const inHall = ({ mode }) => mode === 'fort'
  await closeWithCross(game, view, 'The hall', inHall, title)
  await view.getByRole('heading', { name: 'Recruitment hall' }).waitFor()
  await closeWithCross(game, view, 'The town', inTown)
}

async function checkBlacksmith(game) {
  const { page } = game
  const smith = dialogOf(game, 'Blacksmith')
  const buy = smith.getByRole('button', { name: 'Buy Ballista', exact: true })
  await chooseMore(page, 'Ballista')
  const { blacksmith } = await game.reach('The smith', shows('blacksmith'))
  assert.equal(blacksmith.cost, 2500)
  await smith.getByText('2,500', { exact: true }).waitFor()
  await closeWithCross(game, smith, 'The town', inTown)
  await chooseMore(page, 'Ballista')
  const { resources } = await game.reach(
    'The smith again',
    (state) => shows('blacksmith')(state) && state.blacksmith.canBuy,
  )
  await game.expectCall([1], () => buy.tap())
  await game.reach(
    'The exact price',
    (state) =>
      inTown(state) && state.resources[gold] === resources[gold] - 2500,
  )
}

async function checkThievesGuild(game) {
  const { page } = game
  await chooseMore(page, 'Recruit heroes')
  await game.reach('The tavern', shows('tavern'))
  const tavern = dialogOf(game, 'Tavern')
  await tavern.getByRole('button', { name: /^Thieves.? Guild$/u }).tap()
  const state = await game.reach('The guild', shows('thieves-guild'))
  assert.equal(state.thievesGuild.rows.length, 9)
  const guild = page.getByRole('dialog', { name: /^Thieves.? Guild$/u })
  const rankings = guild.getByRole('table', { name: 'Kingdom rankings' })
  await rankings.getByRole('rowheader', { name: 'Daily income' }).waitFor()
  assert.equal(await rankings.getByRole('rowheader').count(), 9)
  await closeWithCross(game, guild, 'The tavern', shows('tavern'))
  await closeWithCross(game, tavern, 'The town', inTown)
}

async function countRed(game) {
  const { width, height, colourAt } = await pixels(
    game.page.getByRole('region', { name: 'Town buildings' }),
  )
  let total = 0
  for (let row = 0; row < height; row += 1)
    for (let column = 0; column < width; column += 1)
      if (colourAt(column, row).join() === newBuildingRed) total += 1
  return total
}

async function checkConstruction(game) {
  const { page } = game
  const town = page.getByRole('region', { name: 'Town buildings' })
  await town.getByRole('button', { name: 'Village Hall' }).waitFor()
  assert.equal(await countRed(game), 0, 'No contour before building')
  await action(page, 'Build').tap()
  const sheet = dialogOf(game, 'Buildings')
  await sheet.getByRole('button', { name: /^Town Hall/u }).tap()
  const hall = game.state().buildings.find(({ key }) => /townHall$/u.test(key))
  await game.expectCall([8, hall.id], () =>
    sheet.getByRole('button', { name: 'Build', exact: true }).tap(),
  )
  await game.reach(
    'The Town Hall',
    (state) =>
      inTown(state) &&
      state.buildings.some((item) => item.id === hall.id && item.built),
  )
  await sheet.waitFor({ state: 'hidden' })
  await town.getByRole('button', { name: 'Town Hall', exact: true }).waitFor()
  const contour = await steady(game, () => countRed(game))
  assert(contour > 100, `A red contour, not ${contour} pixels`)
  await action(page, 'Back').tap()
  await game.reach('The map', ({ mode }) => mode === 'map')
}

const turnOf = ({ round, activeStack, battleUnits }) => ({
  round,
  activeStack,
  casts: battleUnits.find(({ stackId }) => stackId === activeStack)
    .remainingCasts,
})
const alliesOf = ({ battleUnits }) => battleUnits.filter(({ enemy }) => !enemy)

async function chooseAlly(page, index) {
  await chooseMore(page, 'Targets')
  await action(page, 'Allies').tap()
  await action(page, 'Choose target').tap()
  const entry = new RegExp(`^${index + 1}\\. `, 'u')
  await page.getByRole('menuitem', { name: entry }).tap()
  const card = new RegExp(`^Target · ${index + 1}\\. `, 'u')
  await actionsOf(page).getByRole('button', { name: card }).tap()
  await action(page, 'Choose target').waitFor({ state: 'hidden' })
}

async function checkNeedlessCure(game) {
  const { page } = game
  await meetGuard(game)
  const state = await reachCommander(game, game.state())
  const allies = alliesOf(state)
  for (const { name, currentHealth, maximumHealth } of allies)
    assert.equal(currentHealth, maximumHealth, `${name} is unhurt`)
  assert.equal(state.creatureSpellName, 'Cure')
  const before = turnOf(state)
  await game.command(14, 1)
  const answer = page.getByRole('dialog', { name: 'Game message', exact: true })
  await answer.getByText(/^All allied units are at full health/u).waitFor()
  await answer.getByRole('button', { name: /Confirm$/u }).tap()
  await game.reach(
    'The battle',
    ({ mode, canAct }) => mode === 'battle' && canAct,
  )
  await answer.waitFor({ state: 'hidden' })
  assert.deepEqual(turnOf(game.state()), before, 'The message costs nothing')
  await page.setViewportSize(portrait)
  for (const index of allies.keys()) {
    await chooseAlly(page, index)
    await action(page, 'Cast Cure').waitFor()
    assert(await action(page, 'Cast Cure').isDisabled())
  }
  await game.settle()
  assert.deepEqual(turnOf(game.state()), before, 'Looking costs nothing')
}

for (const kind of ['chromium', 'webkit']) {
  const game = await openNativeGame(kind, { viewport: landscape, changes })
  try {
    await startAdventure(game)
    await checkForecast(game)
    await checkCreature(game)
    await checkBlacksmith(game)
    await checkThievesGuild(game)
    await checkConstruction(game)
    await checkNeedlessCure(game)
    game.finish()
    console.log(
      `PASS ${kind}: forecast, creature, services, construction and needless Cure in the real engine`,
    )
  } finally {
    await game.close()
  }
}
