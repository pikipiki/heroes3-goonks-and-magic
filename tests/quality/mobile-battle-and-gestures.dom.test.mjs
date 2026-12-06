import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest'
import { localeSession } from '../../web/locale-state.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root

function fireDynamicButton(uiName, attrs = {}) {
  const button = document.createElement('button')
  if (uiName) button.dataset.ui = uiName
  for (const [key, value] of Object.entries(attrs)) {
    button.setAttribute(key, value)
  }
  root.append(button)
  button.click()
  button.remove()
}

function makePointer(type, clientX, clientY, pointerId = 1) {
  const event = new MouseEvent(type, { clientX, clientY, bubbles: true })
  event.pointerId = pointerId
  return event
}

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 390, 844)
  setElementSize(root.querySelector('.mobile-top'), 390, 48)
  setElementSize(root.querySelector('.mobile-nav'), 390, 56, 788, 0)
  setElementSize(root.querySelector('#mobile-scene'), 390, 620, 48, 0)
  setElementSize(root.querySelector('#mobile-overview'), 240, 240, 48, 0)
  const scene = root.querySelector('#mobile-scene')
  scene.setPointerCapture = vi.fn()
  scene.hasPointerCapture = vi.fn(() => true)
  scene.releasePointerCapture = vi.fn()
  vi.advanceTimersByTime(500)
})

beforeEach(() => {
  localeSession.language = 'fr'
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  env.restore()
  document.body.innerHTML = ''
})

it('covers battle target picker, spells, inspection refresh, and siege', () => {
  const battleState = buildRichBattleState()
  sendState(battleState, env)

  root.querySelector('[data-ui="battle-view"]').click()
  env.runFrame(80)
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(95, 1, 0)
  root.querySelector('[data-ui="battle-view"]').click()
  env.runFrame(100)

  root.querySelector('[data-ui="targets"]').click()
  const select = root.querySelector('[data-target-select]')
  select.value = '420,260'
  select.dispatchEvent(new Event('change', { bubbles: true }))
  root.querySelector('[data-ui="target-picker-back"]').click()
  expect(root.dataset.targetPicker).toBeUndefined()

  root.querySelector('[data-ui="battle-inspect"]').click()
  sendState({ ...battleState, round: 3 }, env)
  fireDynamicButton('', { 'data-inspect-stack': '1' })
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(
    114,
    1,
    0,
    0,
    0,
    0,
  )
  root.querySelector('[data-ui="close-sheet"]').click()

  sendState(
    buildRichBattleState({
      spellTargeting: true,
      selectedSpell: 'Soin',
      battleCells: [
        { hex: 10, x: 160, y: 260, spellTarget: true },
        { hex: 25, x: 420, y: 260, spellTarget: false },
      ],
    }),
    env,
  )
  expect(root.querySelector('[data-ui="target"]')).toBeNull()
  fireDynamicButton('battle-action')
  fireDynamicButton('wait')
  fireDynamicButton('defend')
  fireDynamicButton('battle-auto')
  fireDynamicButton('battle-retreat')
  vi.advanceTimersByTime(300)

  sendState(
    buildRichBattleState({
      heroHasSpellbook: false,
      activeUnit: {
        ...buildRichBattleState().activeUnit,
        key: 'core:catapult',
      },
      siegeTargets: [{ x: 540, y: 200, name: 'Rempart', hex: 40 }],
    }),
    env,
  )
  fireDynamicButton('battle-magic')
  fireDynamicButton('cast-creature-ability')
  fireDynamicButton('cast-hero-spell')
  fireDynamicButton('', { 'data-battle-target': '420,260' })
  expect(root.querySelector('[data-ui="creature-spell"]')).toBeNull()

  window.dispatchEvent(new Event('goonk-battle-loss-preference'))
  window.dispatchEvent(
    new StorageEvent('storage', { key: 'heroes-goonk.battle-loss-estimates' }),
  )
  window.dispatchEvent(new Event('goonk-battle-click-preference'))
  window.dispatchEvent(new Event('goonk-map-click-preference'))
})

it.each([
  { language: 'fr', attack: 'Attaquer', empty: 'Aucune cible' },
  { language: 'en', attack: 'Attack', empty: 'No target' },
])(
  'clears the target after the last opposing stack leaves in $language',
  ({ language, attack, empty }) => {
    localeSession.language = language
    sendState({ mode: 'map', turn: true }, env)
    const state = buildRichBattleState()
    const [ally, enemy] = state.battleUnits
    const command = env.runtime._vcmiMobileCommand
    const confirm = () =>
      root.querySelector('[data-ui="target-picker-confirm"]')
    sendState(
      {
        ...state,
        battleUnits: [ally, { ...enemy, damageMin: 3, damageMax: 3 }],
      },
      env,
    )
    root.querySelector('[data-ui="targets"]').click()
    expect(confirm().textContent).toContain(attack)
    expect(confirm().textContent).toContain('Gobelin × 15')
    expect(
      confirm().querySelector('.target-split-stats').textContent,
    ).toContain('💥 3 💨 5')

    sendState({ ...state, battleUnits: [ally] }, env)
    expect(confirm().textContent).toContain(empty)
    expect(confirm().disabled).toBe(true)
    const target = root.querySelector('[data-target-select]')
    const pointer = env.runtime._vcmiMobilePointer
    expect(target.value).toBe('')
    pointer.mockClear()
    command.mockClear()
    target.dispatchEvent(new Event('change', { bubbles: true }))
    confirm().click()
    expect(confirm().textContent).toContain(empty)
    expect(pointer).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()

    fireDynamicButton('target-picker-confirm')
    expect(root.dataset.targetPicker).toBeUndefined()
    expect(pointer).not.toHaveBeenCalled()
    expect(command).not.toHaveBeenCalled()
  },
)

it.each([
  { language: 'fr', phase: 'À placer', target: 'Cibler' },
  { language: 'en', phase: 'To place', target: 'Target' },
])(
  'selects an allied unit from the tactics picker in $language',
  ({ language, phase, target }) => {
    localeSession.language = language
    sendState({ mode: 'map', turn: true }, env)
    const state = buildRichBattleState({
      tacticsMode: true,
      canEndTactics: true,
    })
    const ally = state.activeUnit
    sendState(state, env)
    expect(root.querySelector('.battle-turn').textContent).toContain(phase)
    const pointer = env.runtime._vcmiMobilePointer
    pointer.mockClear()
    root.querySelector('[data-ui="tactic-units"]').click()
    const confirm = root.querySelector('[data-ui="target-picker-confirm"]')
    expect(confirm.textContent).toContain(`${target} · 1. ${ally.name}`)
    expect(root.querySelector('[data-target-select]').value).toBe(
      `${ally.x},${ally.y}`,
    )
    confirm.click()
    expect(pointer.mock.calls).toEqual([
      [ally.x, ally.y, 0],
      [ally.x, ally.y, 1],
    ])
    expect(root.querySelector('[data-ui="target-picker-confirm"]')).toBeNull()
  },
)

it('covers tactics targets, scene gestures, map pan, pinch zoom, overview, and wake events', () => {
  vi.advanceTimersByTime(2100)
  const tacticsState = buildRichBattleState({
    tacticsMode: true,
    canEndTactics: true,
  })
  sendState(tacticsState, env)
  root.querySelector('[data-ui="tactic-units"]').click()
  root.querySelector('[data-ui="target-picker-confirm"]').click()
  fireDynamicButton('', { 'data-battle-target': '160,260' })

  setElementSize(root, 844, 390)
  setElementSize(root.querySelector('#mobile-scene'), 600, 320, 48, 0)
  for (const observer of env.resizeObservers) observer()
  sendState(buildRichBattleState(), env)
  root.querySelector('[data-ui="battle-view"]').click()
  env.runFrame(200)

  const scene = root.querySelector('#mobile-scene')
  scene.dispatchEvent(makePointer('pointerdown', 200, 200, 1))
  scene.dispatchEvent(makePointer('pointermove', 230, 210, 1))
  scene.dispatchEvent(makePointer('pointerup', 230, 210, 1))
  scene.dispatchEvent(makePointer('pointerdown', 200, 200, 1))
  scene.dispatchEvent(makePointer('pointercancel', 200, 200, 1))

  scene.dispatchEvent(makePointer('pointerdown', 20, 60, 1))
  scene.dispatchEvent(makePointer('pointerup', 20, 60, 1))

  sendState(
    {
      mode: 'map',
      turn: true,
      heroId: 1,
      heroName: 'Catherine',
      hasPath: true,
      mapOverview: {
        view: { x: 6, y: 6, w: 598, h: 550 },
        rect: { x: 610, y: 26, w: 144, h: 144 },
        width: 144,
        height: 144,
        level: 0,
      },
    },
    env,
  )
  env.runFrame(300)
  scene.dispatchEvent(makePointer('pointerdown', 200, 200, 1))
  scene.dispatchEvent(makePointer('pointermove', 240, 230, 1))
  env.runFrame(316)
  scene.dispatchEvent(makePointer('pointerup', 240, 230, 1))
  expect(env.runtime._vcmiMobilePan).toHaveBeenCalled()

  scene.dispatchEvent(makePointer('pointerdown', 180, 180, 1))
  scene.dispatchEvent(makePointer('pointerdown', 260, 180, 2))
  scene.dispatchEvent(makePointer('pointermove', 320, 180, 2))
  scene.dispatchEvent(makePointer('pointerup', 320, 180, 2))
  scene.dispatchEvent(makePointer('pointerup', 180, 180, 1))

  scene.dispatchEvent(makePointer('pointerdown', 220, 220, 1))
  vi.advanceTimersByTime(650)
  scene.dispatchEvent(makePointer('pointerup', 220, 220, 1))
  vi.advanceTimersByTime(1800)

  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)
  vi.advanceTimersByTime(450)
  env.runFrame(400)
  root
    .querySelector('#mobile-overview')
    .dispatchEvent(makePointer('pointerdown', 60, 60, 1))

  sendState({ mode: 'dialog', dialogKind: 'other' }, env)
  root
    .querySelector('#mobile-overview')
    .dispatchEvent(makePointer('pointerdown', 60, 60, 1))

  window.dispatchEvent(new Event('orientationchange'))
  window.dispatchEvent(new Event('blur'))
  Object.defineProperty(document, 'hidden', { configurable: true, value: true })
  document.dispatchEvent(new Event('visibilitychange'))
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    value: false,
  })
  window.dispatchEvent(new Event('pageshow'))
  vi.advanceTimersByTime(600)
})

it('keeps combat zoom on its camera control during a two-finger gesture', () => {
  const scene = openBattleSurface(
    env,
    root,
    'landscape',
    buildRichBattleState(),
  )
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    env.runtime
  const capture = scene.setPointerCapture
  capture.mockClear()
  scene.dispatchEvent(makePointer('pointerdown', 210, 180, 1))
  scene.dispatchEvent(makePointer('pointerdown', 330, 180, 2))
  expect(capture.mock.calls).toEqual([[1], [2]])
  scene.dispatchEvent(makePointer('pointermove', 430, 180, 2))
  scene.dispatchEvent(makePointer('pointerup', 430, 180, 2))
  scene.dispatchEvent(makePointer('pointerup', 210, 180, 1))
  expect(root.dataset.battleCamera).toBe('whole')
  expect(pointer).not.toHaveBeenCalled()
  expect(command).not.toHaveBeenCalled()

  root.querySelector('[data-ui="battle-view"]').click()
  expect(root.dataset.battleCamera).toBe('close')
})
