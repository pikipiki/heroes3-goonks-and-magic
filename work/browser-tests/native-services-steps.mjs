import assert from 'node:assert/strict'
import { expect } from '../../tests/quality/node_modules/playwright/test.mjs'
import {
  beginAdventure,
  chooseAction,
  openLobby,
  openNativeJourney,
  selectScenario,
  separateRouteAndMove,
  tapBesideHero,
} from './native-journey.mjs'
import { buildServicesMap } from './native-services-map.mjs'

export const wood = 0
export const gold = 6

export async function enableOption({ page, engine }, option) {
  const choice = page.getByRole('radiogroup', { name: option, exact: true })
  const radio = choice.getByRole('radio', { name: 'On', exact: true })
  const before = engine.current().wogOptions
  await radio.tap()
  await expect(radio, `${option} is chosen`).toBeChecked()
  const { wogOptions } = await engine.until(
    (state) => state.wogOptions.join() !== before.join(),
    `The engine records ${option}`,
  )
  await expect(radio, `${option} stays chosen`).toBeChecked()
  return wogOptions
}

async function enableWithJournal(journey, option) {
  const received = []
  const listen = (message) => received.push(message.text())
  journey.page.on('console', listen)
  try {
    return await enableOption(journey, option)
  } catch (cause) {
    throw new Error(`${option} is lost after ${received.join(', ')}`, { cause })
  } finally {
    journey.page.off('console', listen)
  }
}

async function beginWithOption(journey, option) {
  const chosen = await enableWithJournal(journey, option)
  await expect(
    journey.page.getByRole('button', { name: journey.words.start }),
  ).toBeEnabled()
  assert.deepEqual(
    journey.engine.current().wogOptions,
    chosen,
    `The engine keeps ${option} until the adventure starts`,
  )
  await beginAdventure(journey)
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
      page.addInitScript(() => {
        sessionStorage.setItem('heroes-goonk.storage-failed', 'true')
        for (const type of ['pointerdown', 'pointercancel', 'click', 'change'])
          addEventListener(
            type,
            ({ target }) => console.info(type, target.nodeName, target.name),
            true,
          )
      }),
  })
  try {
    await openLobby(journey)
    await selectScenario(journey, name)
    await journey.page.getByRole('button', { name: 'Options WoG' }).tap()
    await beginWithOption(journey, option)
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
