import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  chooseAction,
  openNativeJourney,
  separateRouteAndMove,
  startScenario,
  tapBesideHero,
} from './native-journey.mjs'
import { buildScenario, troops } from './native-scenario.mjs'

const browserName = process.env.TEST_BROWSER || 'chromium'
const scenario = '000 - Siege verification'
const winner = 'Siege winner'
const garrison = 40
const victoryMessage = 'No rival is left standing.'
const lastPlayerStanding = {
  triggeredEvents: {
    standardVictory: {
      condition: ['standardWin'],
      message: victoryMessage,
      effect: { type: 'victory' },
    },
  },
}
const objects = {
  trainingOgre: null,
  trainingGuard: null,
  goonkHero: {
    x: 28,
    y: 31,
    options: {
      type: 'core:christian',
      army: troops({ archangel: 20, archer: 30 }),
      secondarySkills: { 'core:ballistics': 'expert' },
    },
  },
  enemyTown: { options: { army: troops({ pikeman: garrison }) } },
}
const fixture = buildScenario(scenario, objects, lastPlayerStanding)

const wallState = ({ battleCells }, hex) =>
  battleCells.find((cell) => cell.hex === hex).wallState
const troopStrength = ({ battleUnits }) =>
  battleUnits
    .filter(({ enemy, key }) => enemy && key === 'core:pikeman')
    .reduce((total, { count }) => total + count, 0)

async function reachWalls(journey) {
  const { engine } = journey
  await startScenario(journey, scenario)
  await separateRouteAndMove(journey)
  await tapBesideHero(journey, { right: 0, down: -2 })
  await engine.until(({ hasPath }) => hasPath, 'The road to the castle')
  await chooseAction(journey, 'Move')
  const state = await engine.until(
    ({ mode, canAct, round }) => mode === 'battle' && canAct && round > 0,
    'The siege starts',
  )
  assert.equal(state.activeUnit.key, 'core:catapult')
  assert.equal(troopStrength(state), garrison)
  return state
}

async function chooseWall({ page }) {
  const confirm = page.getByRole('button', {
    name: /Attack · 1\. Wall section/,
  })
  await confirm.waitFor()
  return confirm
}

async function renounceShot(journey, before) {
  const { page, engine } = journey
  await chooseAction(journey, 'Targets')
  await chooseWall(journey)
  await page.getByRole('button', { name: 'Back', exact: true }).tap()
  await expect(
    page.getByRole('button', { name: /Attack · 1\. Wall section/ }),
  ).toHaveCount(0)
  const { activeStack, battleCells } = engine.current()
  assert.equal(activeStack, before.activeStack)
  assert.deepEqual(battleCells, before.battleCells, 'No wall is hit')
}

async function breachWall(journey, before) {
  const { engine } = journey
  const walls = before.battleCells.filter(({ siegeTarget }) => siegeTarget)
  assert(walls.every(({ wallState: strength }) => strength === 2))
  await chooseAction(journey, 'Targets')
  await (await chooseWall(journey)).tap()
  const after = await engine.until(
    (state) =>
      state.mode === 'battle' &&
      state.canAct &&
      state.activeStack !== before.activeStack,
    'The catapult finishes its shot',
  )
  const damaged = walls.filter(({ hex }) => wallState(after, hex) < 2)
  assert(damaged.length > 0, 'The catapult damages a wall')
  return damaged.length
}

async function takeCastle({ page, engine }) {
  await page.getByRole('button', { name: 'Start auto combat' }).tap()
  const { battleResult } = await engine.until(
    ({ dialogKind }) => dialogKind === 'battle-result',
    'The siege ends',
  )
  await page
    .getByRole('dialog', { name: 'Victory' })
    .getByRole('button', { name: /Confirm$/ })
    .tap()
  return battleResult
}

async function readOutcome({ page, engine }) {
  const read = []
  const next = ({ mode, dialogKind, dialogPresentation }) =>
    dialogKind === 'high-score' ||
    (mode === 'dialog' &&
      dialogKind !== 'battle-result' &&
      dialogPresentation?.lines?.length > 0 &&
      !read.includes(dialogPresentation.lines[0]))
  let state = await engine.until(next, 'The fall of the castle is announced')
  while (state.dialogKind !== 'high-score') {
    const [line] = state.dialogPresentation.lines
    const message = page.getByRole('dialog', { name: 'Game message' })
    await message.getByText(line.slice(0, 40)).waitFor()
    await message.getByRole('button', { name: /Confirm$/ }).tap()
    read.push(line)
    state = await engine.until(next, 'The game announces the victory')
  }
  assert(
    read.some((line) => /^Blue.*banished from this land/.test(line)),
    'Losing its only castle eliminates the opponent',
  )
  assert.equal(read.at(-1), victoryMessage)
  return state
}

async function recordScore({ page, engine }, { highScore }) {
  const ending = page.getByRole('dialog', { name: 'Victory!' })
  assert.equal(highScore.won, true)
  assert.equal(highScore.unranked, false)
  assert.equal(highScore.name, scenario)
  assert.equal(highScore.days, 1)
  assert(highScore.score > 0)
  await ending.getByText(`1 days · Score: ${highScore.score}`).waitFor()
  await ending.getByRole('textbox', { name: 'Name' }).fill(winner)
  await ending.getByRole('button', { name: /Save score$/ }).tap()
  await engine.untilMode('menu')
  await page.getByRole('button', { name: 'New adventure' }).waitFor()
  return highScore
}

const journey = await openNativeJourney({
  browserName,
  language: 'en',
  scenario: fixture,
})
try {
  const before = await reachWalls(journey)
  await renounceShot(journey, before)
  const damaged = await breachWall(journey, before)
  await takeCastle(journey)
  const { score } = await recordScore(journey, await readOutcome(journey))
  assert.deepEqual(journey.errors, [])
  console.log(
    `PASS siege on ${browserName}: ${damaged} wall sections hit, castle taken, score ${score} recorded`,
  )
} catch (error) {
  await journey.page.screenshot({
    path: `${process.env.RUNNER_TEMP || '/tmp'}/siege-victory-${browserName}.png`,
  })
  throw error
} finally {
  await journey.close()
}
