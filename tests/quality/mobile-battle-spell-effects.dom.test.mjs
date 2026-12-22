import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment
let app

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  app = document.querySelector('#mobile-app')
  setElementSize(app, 844, 390)
  setElementSize(app.querySelector('#mobile-scene'), 640, 320, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it.each([
  ['fr', 'tours'],
  ['en', 'rounds'],
])(
  'mounts the spell-effects line only while there are visible effects in %s',
  (language, durationLabel) => {
    localeSession.language = language
    sendState({ mode: 'map' }, environment)
    const troop = {
      stackId: 7,
      id: 1,
      name: 'Archer',
      count: 10,
      x: 124,
      y: 238,
    }
    const battle = {
      mode: 'battle',
      round: 2,
      turn: true,
      canAct: true,
      activeStack: troop.stackId,
      activeUnit: troop,
      battleUnits: [troop],
    }
    const effects = () => app.querySelector('.battle-spell-effects')
    sendState(battle, environment)
    expect(effects()).toBeNull()

    const enchanted = {
      ...battle,
      battleUnits: [
        {
          ...troop,
          spellEffects: [
            { name: 'Shield', turns: 2 },
            { name: 'Blind', turns: 0 },
          ],
        },
      ],
    }
    sendState(enchanted, environment)
    const firstLine = effects()
    expect(firstLine.textContent).toBe(
      `Shield · 2 ${durationLabel} • Blind · permanent`,
    )
    sendState({ ...enchanted, round: 3 }, environment)
    expect(effects()).toBe(firstLine)

    sendState({ ...enchanted, autoCombat: true }, environment)
    expect(effects()).toBeNull()
    sendState(enchanted, environment)
    expect(effects().textContent).toBe(firstLine.textContent)
    expect(effects()).not.toBe(firstLine)
    sendState(battle, environment)
    expect(effects()).toBeNull()
  },
)

it.each([
  {
    language: 'fr',
    preparing: 'Préparation du combat',
    tactics: 'Placement des troupes',
    fighting: 'Combat en cours',
    commander: 'Commandant',
    health: 'PV',
    damage: 'Dégâts',
    speed: 'Vitesse',
  },
  {
    language: 'en',
    preparing: 'Combat preparation',
    tactics: 'Placing army',
    fighting: 'Battle in progress',
    commander: 'Commander',
    health: 'HP',
    damage: 'Damage',
    speed: 'Speed',
  },
])(
  'uses native status labels and late commander stats in $language',
  ({
    language,
    preparing,
    tactics,
    fighting,
    commander,
    health,
    damage,
    speed,
  }) => {
    localeSession.language = language
    sendState({ mode: 'map' }, environment)
    const waiting = {
      mode: 'battle',
      round: 0,
      turn: true,
      canAct: false,
      battleUnits: [],
    }
    const title = () => app.querySelector('.battle-turn').textContent
    const inspect = () =>
      app.querySelector('[data-ui="battle-inspect-current"]')
    const stats = () => app.querySelector('.battle-unit-stats')

    sendState(waiting, environment)
    expect(title()).toBe(preparing)
    expect(inspect().disabled).toBe(true)
    expect(screen.queryByTitle(damage)).toBeNull()
    sendState(
      { ...waiting, tacticsMode: true, canEndTactics: true },
      environment,
    )
    expect(title()).toBe(tactics)
    sendState({ ...waiting, round: 1 }, environment)
    expect(title()).toBe(fighting)

    const unit = {
      stackId: 7,
      id: 1,
      commander: true,
      count: 1,
      attack: 6,
      defense: 5,
      damage: 4,
      health: 15,
      x: 124,
      y: 238,
    }
    sendState(
      {
        ...waiting,
        round: 1,
        canAct: true,
        activeUnit: unit,
        activeStack: unit.stackId,
        battleUnits: [unit],
      },
      environment,
    )
    expect(title()).toBe(`👑 ${commander}`)
    expect(app.querySelector('.battle-unit-sub').textContent).toBe(
      `× 1 · 15/15 ${health}`,
    )
    expect(stats().querySelector(`[title="${damage}"]`).textContent).toBe(
      '💥 4',
    )
    expect(stats().querySelector(`[title="${speed}"]`).textContent).toBe('💨 —')
  },
)
