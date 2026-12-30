import { screen, userEvent } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { required } from '../../src/browser/required-value.mts'
import { verticalBattleGeometry } from '../../web/battle-vertical.mjs'
import { localeSession } from '../../web/locale-state.mjs'
import { battleHex } from '../../web/mobile-layout.mjs'
import { interruptPointer } from './browser-signal-fixtures.mts'
import { sendState, setElementSize } from './mobile-fixtures.mts'
import { closeGame, openGame } from './mobile-game-fixtures.mts'
import {
  controlPointerCapture,
  touchGestures,
} from './mobile-user-fixtures.mts'

import type { BattlePoint } from './mobile-battle-surface-fixtures.types.mts'
import type { BrowserEnvironment } from './mobile-fixtures.mts'
import type { TouchGestures } from './mobile-user-fixtures.types.mts'

let environment: BrowserEnvironment
const ally = { stackId: 1, id: 1, name: 'Archer', count: 10, x: 160, y: 260 }
const enemy = {
  stackId: 2,
  id: 2,
  name: 'Goblin',
  count: 1,
  enemy: true,
  canMeleeAt: true,
  x: 420,
  y: 260,
}

afterEach(() => closeGame(environment))

async function touch(
  hand: TouchGestures,
  step: 'press' | 'move' | 'release',
  point: BattlePoint,
): Promise<void> {
  await hand[step](point.x, point.y + 48)
}

async function tapProjectedCell(
  hand: TouchGestures,
  point: BattlePoint,
): Promise<void> {
  await touch(hand, 'press', point)
  await touch(hand, 'release', point)
}

function deliverNativePlanes(
  units: readonly (BattlePoint & { readonly stackId: number })[],
): HTMLCanvasElement {
  const ground = document.createElement('canvas')

  ground.width = 800
  ground.height = 600

  const atlas = document.createElement('canvas')

  atlas.width = 1024
  atlas.height = 1024
  vi.stubGlobal('goonkBattlePlanes', { ground })
  vi.stubGlobal('goonkBattleAtlas', atlas)
  vi.stubGlobal(
    'goonkBattleAtlasIds',
    new Map(units.map((unit, index) => [unit.stackId, index])),
  )
  vi.stubGlobal(
    'goonkBattleSpriteBounds',
    [...units].map((unit) => ({
      stackId: unit.stackId,
      x: unit.x - 20,
      y: unit.y - 30,
      w: 40,
      h: 60,
      renderX: unit.x,
      renderY: unit.y,
    })),
  )

  return ground
}

async function expectGesturesToLeaveBattleUntouched(
  scene: HTMLCanvasElement,
  hand: TouchGestures,
  enemyPoint: BattlePoint,
  movePoint: BattlePoint,
  pointer: BrowserEnvironment['runtime']['_vcmiMobilePointer'],
  command: BrowserEnvironment['runtime']['_vcmiMobileCommand'],
): Promise<void> {
  const dragStart = { x: enemyPoint.x - 25, y: enemyPoint.y }

  await touch(hand, 'press', dragStart)
  await touch(hand, 'move', enemyPoint)
  await touch(hand, 'release', enemyPoint)

  expect(pointer).not.toHaveBeenCalled()
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([])

  await touch(hand, 'press', dragStart)

  const mouse = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })

  await mouse.pointer({
    keys: '[MouseLeft>]',
    target: scene,
    coords: { clientX: movePoint.x, clientY: movePoint.y + 48 },
  })

  const capturePointer = scene.setPointerCapture

  if (!vi.isMockFunction(capturePointer)) {
    throw new Error('Missing pointer capture mock')
  }

  const [pointerId] = required<readonly unknown[]>(
    capturePointer.mock.lastCall,
    'last pointer capture',
  )

  if (typeof pointerId !== 'number') {
    throw new Error('Missing pointer capture identifier')
  }

  interruptPointer(scene, pointerId)
  await touch(hand, 'move', enemyPoint)
  await touch(hand, 'release', enemyPoint)

  expect(pointer).not.toHaveBeenCalled()
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([])

  await touch(hand, 'press', enemyPoint)
  hand.cancel()
  await touch(hand, 'release', enemyPoint)

  expect(pointer).not.toHaveBeenCalled()
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([])
}

async function expectCollapsedBattleToIgnoreTouch(
  scene: HTMLCanvasElement,
  hand: TouchGestures,
  enemyPoint: BattlePoint,
  pointer: BrowserEnvironment['runtime']['_vcmiMobilePointer'],
  command: BrowserEnvironment['runtime']['_vcmiMobileCommand'],
): Promise<void> {
  const { clientWidth: width, clientHeight: height } = scene
  const canvas = required(scene.getContext('2d'), 'battle canvas')

  const paintedImage = canvas.drawImage

  if (!vi.isMockFunction(paintedImage)) {
    throw new Error('Missing vertical battle drawing mock')
  }

  const drawn = paintedImage.mock.calls.length

  setElementSize(scene, 0, height, 48, 0)
  await tapProjectedCell(hand, enemyPoint)

  expect(canvas.drawImage).toHaveBeenCalledTimes(drawn)
  expect(pointer).not.toHaveBeenCalled()
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([])

  setElementSize(scene, width, height, 48, 0)
}

it('waits for the native battle planes before accepting targets on the vertical field', async (): Promise<void> => {
  const { env, root, scene, player } = await openGame({
    prepare: () => (localeSession.language = 'en'),
  })

  environment = env

  const hand = touchGestures(player.user, scene)
  const canvas = required(scene.getContext('2d'), 'battle canvas')
  const width = 390
  const height = 620

  setElementSize(root, width, 844)
  setElementSize(scene, width, height, 48, 0)
  controlPointerCapture(scene, true)

  const moveCell = {
    ...required(battleHex({ x: 250, y: 340 }), 'projected battle cell'),
    hex: 12,
    reachable: true,
  }
  const enemyCell = { x: enemy.x, y: enemy.y, hex: 25, actionLabel: 'Attack' }

  sendState(
    {
      mode: 'battle',
      turn: true,
      round: 2,
      canAct: true,
      activeStack: ally.stackId,
      activeUnit: ally,
      battleUnits: [ally, enemy],
      battleCells: [moveCell, enemyCell],
    },
    environment,
  )

  const command = environment.runtime._vcmiMobileCommand
  const pointer = environment.runtime._vcmiMobilePointer

  command.mockClear()

  const fillDrawing = canvas.fillRect

  if (!vi.isMockFunction(fillDrawing)) {
    throw new Error('Missing vertical battle fill mock')
  }

  fillDrawing.mockClear()
  await player.press('Changer la vue du combat')

  expect(command).toHaveBeenLastCalledWith(95, 1, 0, 0, 0, 0)
  expect(root.dataset.verticalBattle).toBe('true')

  const project = verticalBattleGeometry(width, height).project
  const enemyPoint = project(enemy)

  vi.stubGlobal('devicePixelRatio', undefined)
  vi.advanceTimersByTime(450)
  environment.runFrame(500)

  expect(canvas.setTransform).toHaveBeenLastCalledWith(1, 0, 0, 1, 0, 0)
  expect(canvas.fillRect).toHaveBeenCalledWith(0, 0, width, height)

  vi.stubGlobal('devicePixelRatio', 1)
  await tapProjectedCell(hand, enemyPoint)

  expect(pointer).not.toHaveBeenCalled()
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([])

  const ground = deliverNativePlanes([ally, enemy])

  environment.runFrame(520)

  expect(canvas.drawImage).toHaveBeenCalledWith(ground, 0, 0, 800, 600)
  expect(screen.queryByLabelText(/ensemble de la carte|overview/iu)).toBeNull()

  await expectGesturesToLeaveBattleUntouched(
    scene,
    hand,
    enemyPoint,
    project(moveCell),
    pointer,
    command,
  )

  await expectCollapsedBattleToIgnoreTouch(
    scene,
    hand,
    enemyPoint,
    pointer,
    command,
  )
  environment.runFrame(540)

  await tapProjectedCell(hand, project(moveCell))

  expect(pointer).toHaveBeenLastCalledWith(moveCell.x, moveCell.y, 0)

  await tapProjectedCell(hand, enemyPoint)

  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([
    [14, 4, enemyCell.hex, 0, 0, 0],
  ])
})
