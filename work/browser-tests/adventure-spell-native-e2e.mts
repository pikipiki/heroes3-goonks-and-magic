import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  chooseAction,
  openNativeJourney,
  startScenario,
} from './native-journey.mjs'
import { openSpellbook } from './native-hero-sheet.mjs'
import { buildScenario, troops } from './native-scenario.mts'

import type { NativeJourney } from './native-journey.mjs'
import type { PublishedMap } from './native-published-state.mjs'

const browserName = process.env.TEST_BROWSER || 'chromium'
const scenario = '000 - Town Portal verification'
const fixture = buildScenario(scenario, {
  trainingOgre: null,
  trainingGuard: null,
  goonkHero: {
    x: 20,
    y: 20,
    options: {
      type: 'core:christian',
      army: troops({ archangel: 20 }),
      spellBook: ['core:townPortal'],
      artifacts: { spellbook: 'core:spellBook' },
      primarySkills: { attack: 1, defence: 1, spellpower: 1, knowledge: 5 },
    },
  },
})
const savedGame = /Town Portal verification/

const centre = ({
  mapOverview: { viewport },
}: PublishedMap): { column: number; row: number } => ({
  column: viewport.x + viewport.w / 2,
  row: viewport.y + viewport.h / 2,
})

async function castTownPortal(journey: NativeJourney): Promise<number> {
  const { page, engine } = journey
  const before = engine.current()
  const book = await openSpellbook(journey, 'en')
  if (book.spells === undefined) {
    throw new Error('The spellbook has no spells')
  }

  const spell = book.spells.find(({ name }) => name === 'Town Portal')
  if (before === null) {
    throw new Error('Missing hero state')
  }

  if (spell === undefined) {
    throw new Error('Town Portal is missing')
  }

  assert.equal(book.mana, before.heroMana)
  assert(spell.enabled && spell.cost > 0)
  await page
    .getByRole('button', { name: `Town Portal ${spell.cost} mana` })
    .tap()
  await page
    .getByRole('button', { name: `Cast spell · ${spell.cost} mana` })
    .tap()
  await engine.untilMode('town')
  await page.getByRole('button', { name: 'Back', exact: true }).tap()
  const after = await engine.until(
    ({ mode, turn }) => mode === 'map' && turn,
    'The hero leaves the town',
  )
  if (before.heroMana === undefined) {
    throw new Error('Missing mana before the spell')
  }

  assert.equal(after.heroMana, before.heroMana - spell.cost)
  await page.getByRole('button', { name: 'Center on hero' }).tap()
  await engine.until((state): boolean => {
    if (!('mapOverview' in state)) {
      throw new Error('Missing adventure map overview')
    }

    return centre(state).column < 15 && centre(state).row < 15
  }, 'The hero stands at the gate of Goonkbourg')
  return after.heroMana
}

async function finishDay(journey: NativeJourney): Promise<number> {
  await chooseAction(journey, 'End turn')
  const { heroMana } = await journey.engine.until(
    ({ mode, turn, day }) => mode === 'map' && turn && day === 2,
    'The second day starts',
  )
  if (heroMana === undefined) {
    throw new Error('Missing mana on the second day')
  }

  return heroMana
}

async function restart({ page, engine }: NativeJourney): Promise<void> {
  const restarted = engine.until(
    ({ mode, day }) => mode !== 'load' && !day,
    'The game starts again without any adventure',
  )
  await page.reload()
  await restarted
}

async function reloadGame(journey: NativeJourney, mana: number): Promise<void> {
  const { page, engine } = journey
  await page.getByRole('button', { name: 'Game menu' }).tap()
  await page.getByRole('button', { name: 'Save', exact: true }).tap()
  await page.getByText('Game saved.').waitFor()
  await restart(journey)
  const resumed = await engine.until(
    ({ mode, turn, day }) => mode === 'map' && turn && day === 2,
    'The saved game resumes on its second day',
  )
  assert.equal(resumed.heroMana, mana)
}

async function openSaves({ page, engine }: NativeJourney): Promise<void> {
  await page.getByRole('button', { name: 'Load game' }).tap()
  await engine.until(
    ({ mode, lobbyReady }) => mode === 'load' && lobbyReady,
    'The saves are listed',
  )
}

async function deleteAutosave(journey: NativeJourney): Promise<void> {
  const { page, engine } = journey
  await page.getByRole('button', { name: 'Game menu' }).tap()
  await page.getByRole('button', { name: 'New game' }).tap()
  await page.getByRole('button', { name: 'Return to main menu' }).tap()
  await engine.untilMode('menu')
  await openSaves(journey)
  const remove = page.getByRole('button', { name: 'Delete autosave' })
  await remove.tap()
  const question = page.getByRole('dialog', { name: 'Autosave' })
  await question.getByRole('button', { name: 'Cancel' }).tap()
  await expect(page.getByText(savedGame).first()).toBeVisible()
  await remove.tap()
  const reopened = page.waitForEvent('load')
  await question.getByRole('button', { name: 'Delete' }).tap()
  await reopened
  await assertNoSave(journey)
}

async function assertNoSave({ page, engine }: NativeJourney): Promise<void> {
  await engine.until(
    ({ mode, lobbyReady, maps }) =>
      mode === 'load' && lobbyReady && !maps?.length,
    'No save is left',
  )
  await expect(page.getByRole('button', { name: 'Load game' })).toBeDisabled()
  await expect(page.getByText(savedGame)).toHaveCount(0)
}

async function verifyNothingResumes(journey: NativeJourney): Promise<void> {
  await restart(journey)
  await journey.engine.untilMode('menu')
  await openSaves(journey)
  await assertNoSave(journey)
}

const journey = await openNativeJourney({
  browserName,
  language: 'en',
  scenario: fixture,
})
try {
  await startScenario(journey, scenario)
  const mana = await castTownPortal(journey)
  const restored = await finishDay(journey)
  await reloadGame(journey, restored)
  await deleteAutosave(journey)
  await verifyNothingResumes(journey)
  assert.deepEqual(journey.errors, [])
  console.log(
    `PASS adventure spell on ${browserName}: mana ${mana} after the portal, ${restored} on day 2 before and after the reload, autosave kept then deleted`,
  )
} catch (error) {
  await journey.page.screenshot({
    path: `${process.env.RUNNER_TEMP || '/tmp'}/adventure-spell-${browserName}.png`,
  })
  throw error
} finally {
  await journey.close()
}
