import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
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

function buildRichBattleState(overrides = {}) {
  const ally = {
    stackId: 1,
    id: 1,
    name: 'Archer',
    count: 10,
    enemy: false,
    x: 160,
    y: 260,
    attack: 6,
    defense: 3,
    damageMin: 2,
    damageMax: 3,
    speed: 4,
    currentHealth: 10,
    maximumHealth: 10,
    shooter: true,
    canHealOrBuff: true,
    spellEffects: [{ name: 'Hâte', turns: 0 }],
  }
  const enemy = {
    stackId: 2,
    id: 2,
    name: 'Gobelin',
    count: 15,
    enemy: true,
    x: 420,
    y: 260,
    attack: 4,
    defense: 2,
    damageMin: 1,
    damageMax: 2,
    speed: 5,
    currentHealth: 5,
    maximumHealth: 5,
    canShootAt: false,
    canMeleeAt: true,
  }
  const blockedEnemy = {
    stackId: 3,
    id: 3,
    name: 'Orc',
    count: 8,
    enemy: true,
    x: 620,
    y: 260,
    canShootAt: false,
    canMeleeAt: false,
  }
  return {
    mode: 'battle',
    turn: true,
    round: 2,
    canAct: true,
    canWait: true,
    canRetreat: true,
    heroHasSpellbook: true,
    heroCanCast: true,
    activeStack: 1,
    activeUnit: ally,
    battleUnits: [ally, enemy, blockedEnemy],
    battleCells: [
      { hex: 20, x: 248, y: 260, reachable: true, actionLabel: 'Move' },
      { hex: 21, x: 336, y: 260, reachable: false },
      { hex: 25, x: 420, y: 260, reachable: false, actionLabel: 'Attack' },
    ],
    ...overrides,
  }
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

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  installScreenComponents().dispose()
  env.restore()
  document.body.innerHTML = ''
})

it('covers battle target picker, spells, inspection refresh, siege, and precision steps', () => {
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

  fireDynamicButton('battle-move')
  root.querySelector('[data-battle-step="44,0"]').click()
  fireDynamicButton('battle-action')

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
  fireDynamicButton('target')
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
  fireDynamicButton('battle-reuse-spell')
  fireDynamicButton('cast-creature-ability')
  fireDynamicButton('cast-hero-spell')
  fireDynamicButton('cast-from-sheet')
  fireDynamicButton('native-options')
  fireDynamicButton('native-surrender')
  fireDynamicButton('', { 'data-battle-target': '420,260' })
  expect(root.querySelector('[data-ui="creature-spell"]')).toBeNull()

  window.dispatchEvent(new Event('goonk-battle-loss-preference'))
  window.dispatchEvent(
    new StorageEvent('storage', { key: 'heroes-goonk.battle-loss-estimates' }),
  )
  window.dispatchEvent(new Event('goonk-battle-click-preference'))
  window.dispatchEvent(new Event('goonk-map-click-preference'))
})

it('clears the available target when the engine removes the last opposing stack', () => {
  sendState({ mode: 'map', turn: true }, env)
  const state = buildRichBattleState()
  const [ally, enemy] = state.battleUnits
  const command = env.runtime._vcmiMobileCommand
  const confirm = () => root.querySelector('[data-ui="target-picker-confirm"]')
  sendState(
    { ...state, battleUnits: [ally, { ...enemy, damageMin: 3, damageMax: 3 }] },
    env,
  )
  root.querySelector('[data-ui="targets"]').click()
  expect(confirm().textContent).toContain('Gobelin × 15')
  expect(confirm().querySelector('.target-split-stats').textContent).toContain(
    '💥 3 💨 5',
  )

  sendState({ ...state, battleUnits: [ally] }, env)
  expect(confirm().textContent).toContain('Aucune cible')
  expect(confirm().disabled).toBe(true)
  command.mockClear()
  confirm().click()
  expect(command).not.toHaveBeenCalled()
  root.querySelector('[data-ui="target-picker-back"]').click()
})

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
