import assert from 'node:assert/strict'
import {
  beginAdventure,
  chooseAction,
  openLobby,
  openNativeJourney,
  selectScenario,
  tapBesideHero,
} from './native-journey.mjs'
import { buildServicesMap } from './native-services-map.mjs'

export const wood = 0
export const gold = 6

async function enableOption({ page }, option) {
  const choice = page.getByRole('radiogroup', { name: option, exact: true })
  await choice.getByRole('radio', { name: 'On', exact: true }).tap()
}

async function separateRouteAndMove({ page }) {
  const button = (scope, name) =>
    scope.getByRole('button', { name, exact: true })
  await button(page, 'Game menu').tap()
  await button(page.getByRole('dialog'), 'Settings').tap()
  const settings = page.getByRole('dialog', { name: 'Settings' })
  await settings.getByLabel('One-click movement', { exact: true }).uncheck()
  await button(settings, 'Close').tap()
  await settings.waitFor({ state: 'hidden' })
}

export async function playServices(
  { name, objects, water, option, viewport },
  play,
) {
  const journey = await openNativeJourney({
    browserName: process.env.TEST_BROWSER || 'chromium',
    language: 'en',
    viewport,
    scenario: buildServicesMap(name, objects, water),
    prepare: (page) =>
      page.addInitScript(() =>
        sessionStorage.setItem('heroes-goonk.storage-failed', 'true'),
      ),
  })
  try {
    await openLobby(journey)
    await selectScenario(journey, name)
    await journey.page.getByRole('button', { name: 'Options WoG' }).tap()
    await enableOption(journey, option)
    await beginAdventure(journey)
    await separateRouteAndMove(journey)
    await play(journey)
    assert.deepEqual(journey.errors, [], 'No error in the game')
  } catch (error) {
    await journey.page.screenshot({ path: `/tmp/${name}-failure.png` })
    throw error
  } finally {
    await journey.close()
  }
}

export async function walkTo(journey, offset) {
  await tapBesideHero(journey, offset)
  await journey.engine.until(
    ({ hasPath }) => hasPath,
    'The engine plans the path',
  )
  await chooseAction(journey, 'Move')
}

export const spent = (before, after, resource) =>
  before.resources[resource] - after.resources[resource]

export const armyOf = ({ armies }, owner) =>
  (armies.find(({ name }) => name === owner)?.slots ?? [])
    .filter(Boolean)
    .map(({ name, count }) => [name, count])
