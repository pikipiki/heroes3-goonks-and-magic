import { screen, within } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { battlePlayer } from './battle-player-fixtures.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'
import {
  controlPointerCapture,
  gameScene,
  gameShell,
  playerControls,
  touchGestures,
} from './mobile-user-fixtures.mjs'

let env
let root
let scene
let player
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
  root = gameShell()
  scene = gameScene(root)
  player = battlePlayer()
  setElementSize(root, 844, 390)
  setElementSize(scene, 740, 330, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  env.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const preview = () =>
  screen.getByLabelText('Créature sélectionnée').getContext('2d')

const turnTitle = () =>
  within(root).getByRole('heading', { level: 2 }).textContent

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
  sendState({ ...battle, activeUnit: undefined }, env)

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
    {
      ...battle,
      round: 0,
      activeUnit: undefined,
      activeStack: -1,
      battleUnits: [],
    },
    env,
  )

  expect(turnTitle()).toBe('Préparation du combat')
  expect(screen.queryByTitle('Dégâts')).toBeNull()

  const pikeman = {
    ...battle.activeUnit,
    name: 'Piquier',
    damageMin: 4,
    damageMax: 4,
  }

  sendState({ ...battle, activeUnit: pikeman, battleUnits: [pikeman] }, env)

  expect(turnTitle()).toBe('Piquier')
  expect(screen.getByTitle('Dégâts').textContent).toBe('💥 4')

  const legacyTroop = {
    stackId: pikeman.stackId,
    name: pikeman.name,
    x: pikeman.x,
    y: pikeman.y,
    attack: pikeman.attack,
    defense: pikeman.defense,
  }

  sendState({ ...battle, activeUnit: legacyTroop, battleUnits: undefined }, env)

  expect(turnTitle()).toBe('Piquier')
  expect(screen.getByTitle('Dégâts').textContent).toBe('💥 —')
})

it('drops the selected portrait when a target disappears from the native roster', async () => {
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

  const detail = preview()

  await player.pressMore('Cibles')
  env.runFrame(250)

  const [portrait] = player.targetConfirmation().children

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
  expect(player.targetConfirmation().disabled).toBe(true)

  await player.press('Back')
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
  sendState({ ...setup, battleUnits: [], activeUnit: undefined }, env)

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
      activeUnit: undefined,
      activeStack: undefined,
      battleUnits: undefined,
    },
    env,
  )

  expect(turnTitle()).toBe('Préparation du combat')
  expect(within(root).getByText(/^Tour 1/u)).toBeTruthy()

  sendState(
    {
      ...battle,
      activeUnit: active,
      battleUnits: [enemy, ally],
      targetUnit: enemy,
    },
    env,
  )

  expect(turnTitle()).toBe(ally.name)
  expect(within(root).getByText('10/10 PV')).toBeTruthy()
  expect(screen.getByTitle('Attaque').textContent).toBe('⚔️ 6')
})

it('keeps combat framed and submits no order during a two-finger gesture', async () => {
  sendState({ mode: 'map', turn: true }, env)
  sendState(buildRichBattleState(), env)

  expect(root.dataset.battleLayout).toBe('native')

  controlPointerCapture(scene, true)

  const context = scene.getContext('2d')

  const lastBattleFrame = () =>
    context.drawImage.mock.calls.findLast(([canvas]) => canvas === env.canvas)

  const originalFrame = lastBattleFrame()

  expect(originalFrame).toBeDefined()

  const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
    env.runtime

  command.mockClear()
  pointer.mockClear()

  const fingers = touchGestures(player.user, scene)
  const first = await fingers.press(200, 210)

  await fingers.press(300, 210, 'TouchB')
  await fingers.move(430, 210, 'TouchB')
  await fingers.move(120, 210)
  await fingers.release(430, 210, 'TouchB')
  await fingers.release(120, 210)
  env.runFrame(300)

  expect(scene.setPointerCapture.mock.calls).toEqual([[first]])
  expect(lastBattleFrame()).toEqual(originalFrame)
  expect(command).not.toHaveBeenCalled()
  expect(pointer).not.toHaveBeenCalled()
})

it('reframes a zoomed battle immediately with reduced motion enabled', async () => {
  const context = scene.getContext('2d')

  const nativeFrame = () =>
    context.drawImage.mock.calls.findLast(([canvas]) => canvas === env.canvas)

  sendState({ mode: 'map', turn: true }, env)

  const battle = buildRichBattleState()

  sendState(battle, env)
  await playerControls(root).press('Changer la vue du combat')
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
