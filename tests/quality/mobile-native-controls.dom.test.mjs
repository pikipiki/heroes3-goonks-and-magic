import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment
let application

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  application = document.querySelector('#mobile-app')
  setElementSize(application, 390, 844)
  setElementSize(application.querySelector('.mobile-top'), 390, 48)
  setElementSize(application.querySelector('.mobile-nav'), 390, 56, 788, 0)
  setElementSize(application.querySelector('#mobile-scene'), 390, 620, 48, 0)
  vi.advanceTimersByTime(500)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const navigationButton = (action) =>
  application.querySelector(`.mobile-nav [data-ui="${action}"]`)

it('prevents a second wait until the native battle allows the action again', () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  const ready = buildRichBattleState()
  const command = environment.runtime._vcmiMobileCommand
  sendState({ ...ready, canWait: false }, environment)
  command.mockClear()
  const wait = () => navigationButton('wait')
  expect(wait().textContent).toContain('Already waited')
  expect(wait().disabled).toBe(true)
  wait().click()
  expect(command).not.toHaveBeenCalled()

  sendState({ ...ready, round: ready.round + 1 }, environment)
  expect(wait().textContent).toContain('Wait')
  expect(wait().disabled).toBe(false)
  command.mockClear()
  wait().click()
  expect(command).toHaveBeenCalledExactlyOnceWith(
    12,
    ready.activeStack,
    3,
    0,
    0,
    0,
  )
})

it('opens English battle inspection and routes an inspected stack to the engine', () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  const battle = buildRichBattleState()
  sendState(battle, environment)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  navigationButton('battle-inspect').click()
  const sheet = application.querySelector('.mobile-sheet')
  expect(sheet.querySelector('h2').textContent).toBe('Inspect creatures')
  const target = sheet.querySelector('[data-inspect-stack="2"]')
  expect(target.textContent).toContain('Gobelin')
  target.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(114, 2, 0, 0, 0, 0)
  sheet.querySelector('[data-ui="close-sheet"]').click()
})

it('routes the English fort return control to the native castle', () => {
  localeSession.language = 'en'
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  sendState({ mode: 'dialog', dialogKind: 'fort' }, environment)
  const back = navigationButton('back')
  expect(back.textContent).toContain('Back to castle')
  back.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(0, 0, 0, 0, 0, 0)
})

it('waits for the tavern to be built before issuing its native command', () => {
  localeSession.language = 'fr'
  const command = environment.runtime._vcmiMobileCommand
  const town = {
    mode: 'town',
    townName: 'Steadwick',
    armyTownId: 7,
    turn: true,
    buildings: [{ id: 8, key: 'core:tavern', built: false }],
  }
  sendState(town, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(900)
  environment.runFrame(920)
  command.mockClear()

  navigationButton('recruit-heroes').click()
  expect(application.querySelector('.toast-mobile').textContent).toBe(
    'Construis une taverne pour recruter des héros.',
  )
  expect(command).not.toHaveBeenCalled()

  sendState(
    {
      ...town,
      buildings: [{ ...town.buildings[0], built: true }],
    },
    environment,
  )
  navigationButton('recruit-heroes').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(39, 8, 0, 0, 0, 0)
})

it('opens the first available hero’s army when the map has no selected hero', () => {
  localeSession.language = 'en'
  const command = environment.runtime._vcmiMobileCommand
  const hero = { index: 5, name: 'Orrin', movement: 150 }
  sendState({ mode: 'map', turn: true, heroes: [hero] }, environment)
  command.mockClear()

  const troops = navigationButton('heroes')
  expect(troops.disabled).toBe(false)
  troops.click()
  expect(command.mock.calls).toEqual([
    [4, 5, 0, 0, 0, 0],
    [55, 0, 0, 0, 0, 0],
  ])

  sendState(
    {
      mode: 'hero',
      turn: true,
      heroWindow: { id: 21, name: hero.name, owned: true },
      armies: [{ id: 21, slots: [{ id: 1, name: 'Pikeman', count: 6 }] }],
    },
    environment,
  )
  const sheet = application.querySelector('.hero-equipment-page')
  expect(sheet.dataset.inventory).toBe('army')
  expect(sheet.querySelector('[data-army-slot="0"]').textContent).toContain(
    'Pikeman',
  )
})

it('toggles the English landscape battle camera without issuing a battle order', () => {
  localeSession.language = 'en'
  sendState({ mode: 'map' }, environment)
  setElementSize(application, 844, 390)
  setElementSize(application.querySelector('#mobile-scene'), 740, 330, 48, 0)
  sendState(buildRichBattleState(), environment)
  const command = environment.runtime._vcmiMobileCommand
  command.mockClear()
  const camera = application.querySelector('[data-ui="battle-view"]')
  expect(camera.textContent).toBe('Zoom in')
  expect(application.dataset.battleCamera).toBe('whole')

  camera.click()
  expect(camera.textContent).toBe('Full view')
  expect(application.dataset.battleCamera).toBe('close')
  expect(camera.getAttribute('aria-pressed')).toBe('false')
  camera.click()
  expect(camera.textContent).toBe('Zoom in')
  expect(application.dataset.battleCamera).toBe('whole')
  expect(camera.getAttribute('aria-pressed')).toBe('true')
  expect(command).not.toHaveBeenCalled()
})
