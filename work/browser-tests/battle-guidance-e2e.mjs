import assert from 'node:assert/strict'
import sharp from 'sharp'
import { fitNativeBattle } from '../../web/battle-scene.mjs'
import { eventually } from './engine-bridge-fixture.mjs'
import {
  action,
  actionsOf,
  castle,
  chooseMore,
  endTurn,
  guard,
  hero,
  myTurn,
  reachPlacement,
  startAdventure,
} from './native-battle-steps.mjs'
import { openNativeGame } from './native-game.mjs'
import { bottom, right } from './simulated-engine.mjs'

const portrait = { width: 390, height: 844 }
const smallPhone = { width: 320, height: 568 }
const landscape = { width: 844, height: 390 }
const autoCombat = 44
const changes = {
  goonkTown: castle,
  goonkHero: hero(
    [
      ['archangel', 1],
      ['pikeman', 20],
    ],
    { secondarySkills: { 'core:tactics': 'advanced' } },
  ),
  trainingGuard: guard(50),
}
const team = (page) => page.getByRole('group', { name: 'Army controls' })
const activeOf = ({ battleUnits, activeStack }) =>
  battleUnits.find(({ stackId }) => stackId === activeStack)
const colours = {
  cyan: (red, green, blue) => red < 60 && green > 200 && blue > 200,
  gold: (red, green, blue) =>
    red > 230 && green > 190 && green < 240 && blue > 90 && blue < 160,
}

function reachableCells({ battleCells, battleUnits }) {
  const occupied = new Set(battleUnits.flatMap((unit) => unit.occupied))
  return battleCells.filter(
    ({ reachable, hex }) => reachable && !occupied.has(hex),
  )
}

async function paintedPixels(page, spot, matches) {
  const image = sharp(await page.screenshot({ clip: spot })).removeAlpha()
  const { data } = await image.raw().toBuffer({ resolveWithObject: true })
  let count = 0
  for (let index = 0; index < data.length; index += 3)
    if (matches(data[index], data[index + 1], data[index + 2])) count += 1
  return count
}

function freeCell({ battleUnits }, cells) {
  const covers = (unit, cell) =>
    Math.abs(cell.x - unit.x) < 66 &&
    cell.y > unit.y - 114 &&
    cell.y < unit.y + 42
  const cell = cells.find((entry) =>
    battleUnits.every((unit) => !covers(unit, entry)),
  )
  assert(cell, 'A free reachable cell stands away from the troops')
  return cell
}

async function checkMarks(game, state, cells) {
  const { page } = game
  const scene = await page.getByRole('main').boundingBox()
  const layout = fitNativeBattle(
    scene.width,
    scene.height,
    state.focus,
    'whole',
  )
  const place = ({ x: left, y: top }) => ({
    left: scene.x + layout.dx + (left - layout.x) * layout.scale,
    top: scene.y + layout.dy + (top - layout.y) * layout.scale,
  })
  const spotAround = (point, width, height) => {
    const { left, top } = place(point)
    return { x: left - width / 2, y: top - height / 2, width, height }
  }
  const actor = activeOf(state)
  const marks = {
    cyan: spotAround({ x: actor.x, y: actor.y + 14 }, 44, 30),
    gold: spotAround(freeCell(state, cells), 30, 30),
  }
  for (const [colour, spot] of Object.entries(marks))
    await eventually(
      () => paintedPixels(page, spot, colours[colour]),
      (count) => count > 10,
      `The battlefield shows its ${colour} mark ${JSON.stringify(spot)}`,
    )
}

async function checkGuidance(game, label) {
  const { page } = game
  await page.setViewportSize(landscape)
  await game.settle()
  const state = game.state()
  const actor = activeOf(state)
  assert(actor && !actor.enemy, 'A friendly troop acts ' + label)
  const cells = reachableCells(state)
  assert(cells.length > 0, 'The troop can move ' + label)
  await page
    .getByText(new RegExp(`(?:^|\\D)${cells.length} reachable hexes`))
    .waitFor()
  if (!state.activeUnit.commander)
    await page
      .getByRole('heading', { name: new RegExp(`${actor.name}$`) })
      .waitFor()
  const confirm = state.tacticsMode ? '✓ Place' : 'Move'
  assert(await action(page, confirm).isDisabled(), 'Nothing is chosen ' + label)
  await checkMarks(game, state, cells)
  await page.setViewportSize(portrait)
  await game.settle()
  return state.activeStack
}

async function checkControls(game, viewport) {
  const { page } = game
  await page.setViewportSize(viewport)
  await game.settle()
  const scene = await page.getByRole('main').boundingBox()
  const buttons = [
    ...(await team(page).getByRole('button').all()),
    ...(await actionsOf(page).getByRole('button').all()),
  ]
  assert.equal(buttons.length, 5)
  for (const button of buttons) {
    const box = await button.boundingBox()
    const place = JSON.stringify({ box, scene, viewport })
    assert(box.width >= 44 && box.height >= 44, 'Touchable ' + place)
    assert(right(box) <= viewport.width + 1, 'On screen ' + place)
    assert(bottom(box) <= viewport.height + 1, 'On screen ' + place)
    const clear =
      bottom(box) <= scene.y + 1 ||
      box.y >= bottom(scene) - 1 ||
      box.x >= right(scene) - 1
    assert(clear, 'The battlefield stays free ' + place)
  }
}

async function checkPlacement(game) {
  const { page } = game
  const first = await checkGuidance(game, 'before the battle')
  await chooseMore(page, 'Next')
  await game.reach('The next troop', (state) => state.activeStack !== first)
  await checkGuidance(game, 'for the next troop')
  await action(page, '⚔ Fight').tap()
  await myTurn(game)
}

async function checkRetreat(game) {
  const { page } = game
  const { activeStack } = game.state()
  await team(page).getByRole('button', { name: 'More actions' }).tap()
  await page.getByRole('menuitem', { name: 'Retreat' }).tap()
  const question = page.getByRole('dialog', { name: 'Game message' })
  await question.getByText('Are you sure you want to retreat?').waitFor()
  await question.getByRole('button', { name: 'Close' }).tap()
  const state = await myTurn(game)
  assert.equal(state.activeStack, activeStack, 'Staying keeps the turn')
}

async function checkAutoCombat(game) {
  const { page } = game
  await team(page).getByRole('button', { name: 'Start auto combat' }).tap()
  await game.reach(
    'The computer plays',
    (state) => state.autoCombat && !state.canAct,
  )
  await game.command(autoCombat, 1)
  await game.command(autoCombat, 1)
  assert(game.state().autoCombat, 'Starting twice never stops it')
  await team(page).getByRole('button', { name: 'Stop auto combat' }).tap()
  await myTurn(game, (state) => !state.autoCombat)
}

async function finishAutomatically(game) {
  const { page } = game
  await team(page).getByRole('button', { name: 'Start auto combat' }).tap()
  await page
    .getByRole('dialog', { name: /^(?:Victory|Defeat)$/ })
    .getByRole('button', { name: /Confirm$/ })
    .tap()
  await game.reach('The map again', ({ mode, turn }) => mode === 'map' && turn)
}

for (const kind of ['chromium', 'webkit']) {
  const game = await openNativeGame(kind, { viewport: portrait, changes })
  try {
    await startAdventure(game)
    const { tacticsMode } = await reachPlacement(game)
    assert(tacticsMode, 'The Tactics skill opens the placement')
    await checkPlacement(game)
    await checkGuidance(game, 'on the first turn')
    for (const viewport of [smallPhone, landscape, portrait])
      await checkControls(game, viewport)
    await checkRetreat(game)
    await checkAutoCombat(game)
    await checkGuidance(game, 'after auto combat')
    await endTurn(game, () => chooseMore(game.page, 'Wait'))
    await checkGuidance(game, 'after waiting')
    await finishAutomatically(game)
    game.finish()
    console.log('PASS', kind, 'placement, guidance, retreat and auto combat')
  } finally {
    await game.close()
  }
}
