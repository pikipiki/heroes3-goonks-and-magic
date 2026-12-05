import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { setBattleOneClick } from '../../web/battle-preferences.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

const actor = { stackId: 7, id: 1, name: 'Archer', count: 10, x: 124, y: 238 }
const destination = { hex: 56, x: 256, y: 238, reachable: true }
const battle = {
  mode: 'battle',
  turn: true,
  round: 1,
  canAct: true,
  activeStack: actor.stackId,
  activeUnit: actor,
  battleUnits: [actor],
}

let environment
let root

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv()
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  for (const selector of ['#mobile-scene', '#battle-strategic-scene']) {
    const surface = root.querySelector(selector)
    surface.setPointerCapture = vi.fn()
    surface.hasPointerCapture = vi.fn(() => true)
    surface.releasePointerCapture = vi.fn()
  }
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

beforeEach(() => {
  localeSession.language = 'fr'
  vi.advanceTimersByTime(1000)
})

function openBattle(orientation, state) {
  sendState({ mode: 'map', turn: true }, environment)
  const portrait = orientation === 'portrait'
  setElementSize(root, portrait ? 390 : 844, portrait ? 844 : 390)
  const scene = root.querySelector('#mobile-scene')
  const strategy = root.querySelector('#battle-strategic-scene')
  setElementSize(scene, portrait ? 390 : 740, portrait ? 490 : 330, 48, 0)
  setElementSize(strategy, 390, 271, 48, 0)
  sendState(state, environment)
  vi.advanceTimersByTime(450)
  environment.runFrame(500)
  environment.runFrame(520)
  expect(root.dataset.battleLayout).toBe(portrait ? 'dual' : 'native')
  environment.runtime._vcmiMobileCommand.mockClear()
  environment.runtime._vcmiMobilePointer.mockClear()
  return portrait ? strategy : scene
}

function tapCell(surface, cell) {
  const [
    ,
    sourceX,
    sourceY,
    sourceWidth,
    sourceHeight,
    destinationX,
    destinationY,
    destinationWidth,
    destinationHeight,
  ] = surface
    .getContext('2d')
    .drawImage.mock.calls.findLast(([canvas]) => canvas === environment.canvas)
  const viewport = surface.getBoundingClientRect()
  for (const type of ['pointerdown', 'pointerup']) {
    const pointer = new MouseEvent(type, {
      bubbles: true,
      clientX:
        viewport.left +
        destinationX +
        ((cell.x - sourceX) * destinationWidth) / sourceWidth,
      clientY:
        viewport.top +
        destinationY +
        ((cell.y - sourceY) * destinationHeight) / sourceHeight,
    })
    Object.defineProperty(pointer, 'pointerId', { value: 1 })
    surface.dispatchEvent(pointer)
  }
}

it.each(['portrait', 'landscape'])(
  'sends a single native move when the player confirms a preview in %s',
  (orientation) => {
    const surface = openBattle(orientation, {
      ...battle,
      battleCells: [{ ...destination, actionLabel: 'Move' }],
    })
    const command = environment.runtime._vcmiMobileCommand
    const move = () => root.querySelector('[data-ui="battle-action"]')
    expect(move().disabled).toBe(true)

    tapCell(surface, destination)
    expect(
      environment.runtime._vcmiMobilePointer,
    ).toHaveBeenCalledExactlyOnceWith(destination.x, destination.y, 0)
    expect(move().disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()

    move().click()
    expect(move().disabled).toBe(true)
    move().click()
    expect(command).toHaveBeenCalledExactlyOnceWith(
      14,
      4,
      destination.hex,
      0,
      0,
      0,
    )
  },
)

it.each(['portrait', 'landscape'])(
  'places a troop through the tactical control in %s',
  (orientation) => {
    const surface = openBattle(orientation, {
      ...battle,
      round: 0,
      tacticsMode: true,
      canEndTactics: true,
      battleCells: [destination],
    })
    const pointer = environment.runtime._vcmiMobilePointer
    const command = environment.runtime._vcmiMobileCommand
    const place = () => root.querySelector('[data-ui="target"]')
    expect(place().disabled).toBe(true)

    tapCell(surface, destination)
    expect(pointer).toHaveBeenCalledExactlyOnceWith(
      destination.x,
      destination.y,
      0,
    )
    expect(place().disabled).toBe(false)
    place().click()
    place().click()
    expect(pointer.mock.calls).toEqual([
      [destination.x, destination.y, 0],
      [destination.x, destination.y, 1],
    ])
    expect(command).not.toHaveBeenCalled()
  },
)

it.each(['portrait', 'landscape'])(
  'moves immediately only to a reachable cell in %s with one-click movement',
  (orientation) => {
    setBattleOneClick(true)
    try {
      const blocked = { hex: 58, x: 344, y: 238, reachable: false }
      const surface = openBattle(orientation, {
        ...battle,
        battleCells: [{ ...destination, actionLabel: 'Move' }, blocked],
      })
      const command = environment.runtime._vcmiMobileCommand
      const pointer = environment.runtime._vcmiMobilePointer
      tapCell(surface, blocked)
      expect(command).not.toHaveBeenCalled()
      expect(pointer).not.toHaveBeenCalled()
      expect(root.querySelector('.toast-mobile').textContent).toContain(
        'hors de portée ou bloquée',
      )

      tapCell(surface, destination)
      tapCell(surface, destination)
      expect(command).toHaveBeenCalledExactlyOnceWith(
        14,
        4,
        destination.hex,
        0,
        0,
        0,
      )
      expect(pointer).not.toHaveBeenCalled()
    } finally {
      setBattleOneClick(false)
    }
  },
)

it.each([
  ['fr', true, 'Choisis une section de rempart marquée en rouge'],
  ['en', true, 'Choose a red wall target'],
  ['fr', false, 'Choisis un ennemi ou un rempart marqué en rouge'],
  ['en', false, 'Choose an enemy or a red wall target'],
])(
  'uses the wall targets supplied by the engine in %s, catapult %s',
  async (language, catapult, hint) => {
    localeSession.language = language
    const activeUnit = catapult ? { ...actor, key: 'core:catapult' } : actor
    const enemy = {
      stackId: 8,
      id: 2,
      name: 'Pikeman',
      count: 15,
      enemy: true,
      x: 420,
      y: 238,
    }
    const wall = {
      hex: 64,
      x: 608,
      y: 238,
      siegeTarget: true,
      actionLabel: 'Attack',
    }
    openBattle('landscape', {
      ...battle,
      activeUnit,
      battleUnits: [activeUnit, enemy],
      battleCells: [wall],
    })
    expect(root.querySelector('.battle-selection').textContent).toContain(hint)
    root.querySelector('[data-ui="targets"]').click()
    root.querySelector('[data-ui="battle-enemies"]').click()
    root.querySelector('.target-picker-split .ui-split-button__toggle').click()
    await vi.advanceTimersByTimeAsync(220)
    const choices = [
      ...document.querySelectorAll('.MuiMenu-list .MuiMenuItem-root'),
    ]
    expect(choices).toHaveLength(catapult ? 1 : 2)
    expect(
      choices.some((choice) => choice.textContent.includes('Pikeman')),
    ).toBe(!catapult)
    choices
      .find((choice) => choice.textContent.includes('Wall section 1'))
      .click()
    await vi.advanceTimersByTimeAsync(220)
    const confirm = root.querySelector('[data-ui="target-picker-confirm"]')
    expect(confirm.querySelector('.siege-target-icon')).not.toBeNull()
    expect(environment.runtime._vcmiMobileCommand).not.toHaveBeenCalled()
    confirm.click()
    expect(
      environment.runtime._vcmiMobileCommand,
    ).toHaveBeenCalledExactlyOnceWith(14, 4, wall.hex, 0, 0, 0)
  },
)

it('waits for the native actor to start or stop queued auto combat', () => {
  const ready = {
    ...battle,
    autoCombat: false,
    manualControl: true,
    canAutoCombat: true,
  }
  openBattle('landscape', {
    ...ready,
    canAct: false,
    canAutoCombat: false,
    canQueueAutoCombat: true,
  })
  const auto = () => root.querySelector('[data-ui="battle-auto"]')
  const hint = () => root.querySelector('.battle-selection').textContent
  const command = environment.runtime._vcmiMobileCommand

  auto().click()
  auto().click()
  expect(command).not.toHaveBeenCalled()
  expect(auto().getAttribute('aria-busy')).toBe('true')
  expect(hint()).toContain('Autocombat dès que ta troupe peut jouer')

  sendState(ready, environment)
  expect(command).toHaveBeenCalledExactlyOnceWith(44, 1, 0, 0, 0, 0)
  sendState({ ...ready, autoCombat: true }, environment)
  expect(auto().getAttribute('aria-busy')).toBe('false')
  expect(auto().getAttribute('aria-pressed')).toBe('true')

  auto().click()
  expect(command).toHaveBeenLastCalledWith(44, 0, 0, 0, 0, 0)
  sendState({ ...ready, manualControl: false, canAct: false }, environment)
  expect(auto().getAttribute('aria-busy')).toBe('false')
  expect(hint()).toContain('Attente de ton prochain tour')
  expect(root.querySelector('[data-ui="wait"]').disabled).toBe(true)
  sendState(ready, environment)
  expect(root.querySelector('[data-ui="wait"]').disabled).toBe(false)
  expect(command).toHaveBeenCalledTimes(2)
})
