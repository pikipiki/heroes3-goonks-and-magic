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
const scenario = '000 - Retreat verification'
const hero = 'Christian'
const fixture = buildScenario(scenario, {
  trainingOgre: null,
  trainingGuard: { x: 12, y: 9, options: { amount: 200 } },
  goonkHero: {
    x: 8,
    y: 9,
    options: {
      type: 'core:christian',
      army: troops({ archangel: 1, pikeman: 20 }),
    },
  },
})
const heroCard = ({ page }) => page.getByRole('button', { name: hero })

async function meetGuards(journey) {
  const { engine } = journey
  await startScenario(journey, scenario)
  await separateRouteAndMove(journey)
  await heroCard(journey).waitFor()
  await tapBesideHero(journey, { right: 4, down: 0 })
  await engine.until(({ hasPath }) => hasPath, 'The road to the guards')
  await chooseAction(journey, 'Move')
  return engine.until(
    ({ mode, canAct, round }) => mode === 'battle' && canAct && round > 0,
    'The battle starts',
  )
}

const stackOf = ({ battleUnits }, stackId) =>
  battleUnits.find((unit) => unit.stackId === stackId)

async function defend(journey, before) {
  const { engine } = journey
  await chooseAction(journey, '⛨ Defend')
  const after = await engine.until(
    ({ mode, canAct, activeStack }) =>
      mode === 'battle' && canAct && activeStack !== before.activeStack,
    'The next troop plays',
  )
  const defended = stackOf(after, before.activeStack)
  const earlier = stackOf(before, before.activeStack)
  assert.equal(defended.x, earlier.x)
  assert.equal(defended.y, earlier.y)
  assert(
    defended.defense > earlier.defense,
    `Defending raises the defence: ${earlier.defense} then ${defended.defense}`,
  )
  return after
}

async function letFirstTroopWait(journey, started) {
  const { page, engine, words } = journey
  assert.equal(started.canWait, true)
  await chooseAction(journey, 'Wait')
  let state = await engine.until(
    ({ mode, canAct, activeStack }) =>
      mode === 'battle' && canAct && activeStack !== started.activeStack,
    'Another troop plays while the first one waits',
  )
  let defended = 0
  while (state.activeStack !== started.activeStack) {
    state = await defend(journey, state)
    defended++
  }
  assert.equal(state.round, started.round, 'It plays again in the same round')
  assert.equal(state.canWait, false)
  await page
    .getByRole('navigation', { name: words.actions })
    .getByRole('button', { name: words.more })
    .tap()
  await expect(
    page.getByRole('menuitem', { name: 'Already waited' }),
  ).toBeDisabled()
  await page.keyboard.press('Escape')
  return { state, defended }
}

async function askRetreat({ page }) {
  await page
    .getByRole('group', { name: 'Army controls' })
    .getByRole('button', { name: 'More actions' })
    .tap()
  await page.getByRole('menuitem', { name: 'Retreat' }).tap()
  const question = page.getByRole('dialog', { name: 'Game message' })
  await question.getByText('Are you sure you want to retreat?').waitFor()
  return question
}

async function stay(journey, { activeStack }) {
  const question = await askRetreat(journey)
  await question.getByRole('button', { name: 'Close' }).tap()
  const state = await journey.engine.until(
    ({ mode, canAct }) => mode === 'battle' && canAct,
    'The battle resumes',
  )
  assert.equal(state.activeStack, activeStack, 'Staying keeps the turn')
}

async function retreat(journey) {
  const { page, engine } = journey
  const question = await askRetreat(journey)
  await question.getByRole('button', { name: /Confirm$/ }).tap()
  await engine.until(
    ({ dialogKind }) => dialogKind === 'battle-result',
    'The battle ends',
  )
  await page
    .getByRole('dialog', { name: 'Defeat' })
    .getByRole('button', { name: /Confirm$/ })
    .tap()
  await engine.until(({ mode, turn }) => mode === 'map' && turn, 'The map')
  await expect(heroCard(journey)).toHaveCount(0)
}

async function findHeroInTavern(journey) {
  await chooseAction(journey, 'Towns')
  await journey.engine.untilMode('town')
  await chooseAction(journey, 'Recruit heroes')
  await journey.page.getByText(hero).first().waitFor()
}

const journey = await openNativeJourney({
  browserName,
  language: 'en',
  scenario: fixture,
})
try {
  const started = await meetGuards(journey)
  const { state, defended } = await letFirstTroopWait(journey, started)
  assert(defended > 0)
  await stay(journey, state)
  await retreat(journey)
  await findHeroInTavern(journey)
  assert.deepEqual(journey.errors, [])
  console.log(
    `PASS retreat on ${browserName}: first troop waited, ${defended} troops defended, retreat refused then accepted, hero gone from the map and back at the tavern`,
  )
} catch (error) {
  await journey.page.screenshot({
    path: `${process.env.RUNNER_TEMP || '/tmp'}/retreat-${browserName}.png`,
  })
  throw error
} finally {
  await journey.close()
}
