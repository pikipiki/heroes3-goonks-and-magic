import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root
const reducedMotion = { matches: false }

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv()
  const systemMedia = matchMedia.getMockImplementation()
  matchMedia.mockImplementation((query) =>
    query === '(prefers-reduced-motion: reduce)'
      ? {
          ...systemMedia(query),
          get matches() {
            return reducedMotion.matches
          },
        }
      : systemMedia(query),
  )
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 844, 390)
  setElementSize(root.querySelector('#mobile-scene'), 740, 330, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  env.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('keeps painting a friendly battle preview when the native active stack is missing', () => {
  const active = {
    stackId: 7,
    id: 1,
    name: 'Archer',
    count: 10,
    x: 124,
    y: 238,
  }
  const ally = { ...active, stackId: 9, id: 2, name: 'Pikeman' }
  const enemy = { ...active, stackId: 10, id: 3, name: 'Imp', enemy: true }
  const atlas = document.createElement('canvas')
  vi.stubGlobal('goonkBattleAtlas', atlas)
  vi.stubGlobal(
    'goonkBattleAtlasIds',
    new Map([
      [ally.stackId, 0],
      [active.stackId, 1],
      [enemy.stackId, 2],
    ]),
  )
  const battle = {
    mode: 'battle',
    turn: true,
    round: 1,
    canAct: true,
    activeStack: 99,
    activeUnit: active,
    battleUnits: [enemy, ally, active],
  }
  const preview = () =>
    root.querySelector('#battle-creature-detail').getContext('2d')

  sendState(battle, env)
  expect(preview().drawImage).toHaveBeenLastCalledWith(
    atlas,
    136,
    8,
    112,
    112,
    2,
    2,
    124,
    124,
  )

  preview().drawImage.mockClear()
  sendState({ ...battle, activeUnit: null }, env)
  expect(preview().drawImage).toHaveBeenLastCalledWith(
    atlas,
    8,
    8,
    112,
    112,
    2,
    2,
    124,
    124,
  )
})

it('shows preparation until the engine publishes a troop with fixed damage', () => {
  sendState({ mode: 'map', turn: true }, env)
  const battle = buildRichBattleState()
  sendState(
    { ...battle, round: 0, activeUnit: null, activeStack: -1, battleUnits: [] },
    env,
  )
  const turn = root.querySelector('.battle-turn')
  const stats = root.querySelector('.battle-unit-stats')
  expect(turn.textContent).toBe('Préparation du combat')
  expect(stats.hidden).toBe(true)

  const pikeman = {
    ...battle.activeUnit,
    name: 'Piquier',
    damageMin: 4,
    damageMax: 4,
  }
  sendState({ ...battle, activeUnit: pikeman, battleUnits: [pikeman] }, env)
  expect(turn.textContent).toBe('Piquier')
  expect(stats.hidden).toBe(false)
  expect(stats.querySelector('[title="Dégâts"]').textContent).toBe('💥 4')

  const legacyTroop = {
    stackId: pikeman.stackId,
    name: pikeman.name,
    x: pikeman.x,
    y: pikeman.y,
    attack: pikeman.attack,
    defense: pikeman.defense,
  }
  sendState({ ...battle, activeUnit: legacyTroop, battleUnits: undefined }, env)
  expect(turn.textContent).toBe('Piquier')
  expect(stats.hidden).toBe(false)
  expect(stats.querySelector('[title="Dégâts"]').textContent).toBe('💥 —')
})

it('drops the selected portrait when a target disappears from the native roster', () => {
  sendState({ mode: 'map', turn: true }, env)
  const battle = buildRichBattleState()
  const [ally, enemy] = battle.battleUnits
  const atlas = document.createElement('canvas')
  vi.stubGlobal('goonkBattleAtlas', atlas)
  vi.stubGlobal(
    'goonkBattleAtlasIds',
    new Map([
      [ally.stackId, 0],
      [enemy.stackId, 1],
    ]),
  )
  const setup = { ...battle, battleUnits: [ally, enemy] }
  sendState(setup, env)
  const detail = root.querySelector('#battle-creature-detail').getContext('2d')
  root.querySelector('[data-ui="targets"]').click()
  env.runFrame(250)
  const portrait = root.querySelector('.target-split-art')
  expect(portrait.dataset.unitPreview).toBe(`${enemy.x},${enemy.y}`)
  expect(portrait.getContext('2d').drawImage).toHaveBeenLastCalledWith(
    atlas,
    136,
    8,
    112,
    112,
    1,
    1,
    88,
    88,
  )

  sendState({ ...setup, battleUnits: [ally] }, env)
  expect(portrait.isConnected).toBe(false)
  const confirm = root.querySelector('[data-ui="target-picker-confirm"]')
  expect(confirm.disabled).toBe(true)
  root.querySelector('[data-ui="target-picker-back"]').click()
  env.runFrame(270)
  expect(detail.drawImage).toHaveBeenLastCalledWith(
    atlas,
    8,
    8,
    112,
    112,
    2,
    2,
    124,
    124,
  )

  detail.drawImage.mockClear()
  detail.clearRect.mockClear()
  sendState({ ...setup, battleUnits: [], activeUnit: null }, env)
  expect(detail.clearRect).toHaveBeenCalledWith(0, 0, 128, 128)
  expect(detail.drawImage).not.toHaveBeenCalled()
})

it('uses the allied creature data when the active unit arrives without a stack identifier', () => {
  sendState({ mode: 'map', turn: true }, env)
  const battle = buildRichBattleState()
  const [friend, opponent] = battle.battleUnits
  const ally = { ...friend, count: undefined }
  const enemy = { ...opponent, id: ally.id, attack: 23 }
  const active = { id: ally.id, name: ally.name }

  sendState(
    {
      ...battle,
      round: undefined,
      canAct: false,
      activeUnit: null,
      activeStack: undefined,
      battleUnits: undefined,
    },
    env,
  )
  expect(root.querySelector('.battle-turn').textContent).toBe(
    'Préparation du combat',
  )
  expect(root.querySelector('.battle-selection').textContent).toMatch(/^Tour 1/)

  sendState(
    {
      ...battle,
      activeUnit: active,
      battleUnits: [enemy, ally],
      targetUnit: enemy,
    },
    env,
  )
  expect(root.querySelector('.battle-turn').textContent).toBe(ally.name)
  expect(root.querySelector('.battle-unit-sub').textContent).toBe('10/10 PV')
  expect(
    root.querySelector('.battle-unit-stats [title="Attaque"]').textContent,
  ).toBe('⚔️ 6')
  expect(root.querySelector('.scene-hint').textContent).toContain(
    'Gobelin × 15 — Confirme ton action.',
  )
})

it('keeps combat framed and submits no order during a two-finger gesture', () => {
  sendState({ mode: 'map', turn: true }, env)
  sendState(buildRichBattleState(), env)
  const scene = root.querySelector('#mobile-scene')
  expect(root.dataset.battleLayout).toBe('native')
  const capture = vi.fn()
  scene.setPointerCapture = capture
  const context = scene.getContext('2d')
  const lastBattleFrame = () =>
    context.drawImage.mock.calls.findLast(([canvas]) => canvas === env.canvas)
  const originalFrame = lastBattleFrame()
  expect(originalFrame).toBeDefined()
  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    env.runtime
  command.mockClear()
  pointer.mockClear()

  function gesture(type, pointerId, clientX) {
    const event = new MouseEvent(type, { clientX, clientY: 210, bubbles: true })
    Object.defineProperty(event, 'pointerId', { value: pointerId })
    scene.dispatchEvent(event)
  }

  gesture('pointerdown', 1, 200)
  gesture('pointerdown', 2, 300)
  gesture('pointermove', 2, 430)
  gesture('pointermove', 1, 120)
  gesture('pointerup', 2, 430)
  gesture('pointerup', 1, 120)
  env.runFrame(300)
  expect(capture.mock.calls).toEqual([[1], [2]])
  expect(lastBattleFrame()).toEqual(originalFrame)
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()
})

it('reframes a zoomed battle immediately with reduced motion enabled', () => {
  const scene = root.querySelector('#mobile-scene')
  const context = scene.getContext('2d')
  const nativeFrame = () =>
    context.drawImage.mock.calls.findLast(([canvas]) => canvas === env.canvas)
  sendState({ mode: 'map', turn: true }, env)
  const battle = buildRichBattleState()
  sendState(battle, env)
  root.querySelector('.battle-view').click()
  env.runFrame(400)
  const previousFrame = nativeFrame()

  reducedMotion.matches = true
  try {
    const rangedAlly = { ...battle.activeUnit, x: 634, y: 430 }
    sendState(
      { ...battle, activeUnit: rangedAlly, battleUnits: [rangedAlly] },
      env,
    )
    expect(nativeFrame()).not.toEqual(previousFrame)
    const reframed = nativeFrame()
    env.runFrame(420)
    env.runFrame(440)
    expect(nativeFrame()).toEqual(reframed)
  } finally {
    reducedMotion.matches = false
  }
})
