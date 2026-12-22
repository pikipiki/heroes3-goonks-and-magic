import { screen } from 'storybook/test'
import { afterEach, expect, it, vi } from 'vitest'
import { verticalBattleGeometry } from '../../web/battle-vertical.mjs'
import { battleHex } from '../../web/mobile-layout.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let environment

afterEach(() => {
  installScreenComponents().dispose()
  environment?.restore()
  vi.clearAllTimers()
  vi.useRealTimers()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

function sendProjectedPointer(scene, type, point, pointerId = 1) {
  const pointer = new MouseEvent(type, {
    bubbles: true,
    clientX: point.x,
    clientY: point.y + 48,
  })
  Object.defineProperty(pointer, 'pointerId', { value: pointerId })
  scene.dispatchEvent(pointer)
}

function tapProjectedCell(scene, point) {
  sendProjectedPointer(scene, 'pointerdown', point)
  sendProjectedPointer(scene, 'pointerup', point)
}

function deliverNativePlanes(units) {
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

function expectGesturesToLeaveBattleUntouched(
  scene,
  enemyPoint,
  movePoint,
  pointer,
  command,
) {
  const dragStart = { x: enemyPoint.x - 25, y: enemyPoint.y }
  sendProjectedPointer(scene, 'pointerdown', dragStart)
  sendProjectedPointer(scene, 'pointermove', enemyPoint)
  sendProjectedPointer(scene, 'pointerup', enemyPoint)
  expect(pointer).not.toHaveBeenCalled()
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([])

  sendProjectedPointer(scene, 'pointerdown', dragStart)
  sendProjectedPointer(scene, 'pointerdown', movePoint, 2)
  sendProjectedPointer(scene, 'pointercancel', movePoint, 2)
  sendProjectedPointer(scene, 'pointermove', enemyPoint)
  sendProjectedPointer(scene, 'pointerup', enemyPoint)
  expect(pointer).not.toHaveBeenCalled()
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([])
}

function expectCollapsedBattleToIgnoreTouch(
  scene,
  enemyPoint,
  pointer,
  command,
) {
  const { clientWidth: width, clientHeight: height } = scene
  const canvas = scene.getContext('2d')
  const drawn = canvas.drawImage.mock.calls.length
  setElementSize(scene, 0, height, 48, 0)
  tapProjectedCell(scene, enemyPoint)
  expect(canvas.drawImage).toHaveBeenCalledTimes(drawn)
  expect(pointer).not.toHaveBeenCalled()
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([])
  setElementSize(scene, width, height, 48, 0)
}

it('waits for the native battle planes before accepting targets on the vertical field', async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  const root = document.querySelector('#mobile-app')
  const scene = root.querySelector('#mobile-scene')
  const canvas = scene.getContext('2d')
  const width = 390
  const height = 620
  setElementSize(root, width, 844)
  setElementSize(scene, width, height, 48, 0)
  scene.setPointerCapture = vi.fn()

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
  const moveCell = {
    ...battleHex({ x: 250, y: 340 }),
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
  const viewButton = root.querySelector('.battle-view')
  const command = environment.runtime._vcmiMobileCommand
  const pointer = environment.runtime._vcmiMobilePointer
  command.mockClear()
  canvas.fillRect.mockClear()
  viewButton.click()
  expect(command).toHaveBeenLastCalledWith(95, 1, 0)
  expect(root.dataset.verticalBattle).toBe('true')

  const project = verticalBattleGeometry(width, height).project
  const enemyPoint = project(enemy)
  vi.advanceTimersByTime(450)
  environment.runFrame(500)
  expect(canvas.fillRect).toHaveBeenCalledWith(0, 0, width, height)
  tapProjectedCell(scene, enemyPoint)
  expect(pointer).not.toHaveBeenCalled()
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([])

  const ground = deliverNativePlanes([ally, enemy])

  environment.runFrame(520)
  expect(canvas.drawImage).toHaveBeenCalledWith(ground, 0, 0, 800, 600)
  expect(screen.queryByLabelText(/ensemble de la carte|overview/iu)).toBeNull()
  expectGesturesToLeaveBattleUntouched(
    scene,
    enemyPoint,
    project(moveCell),
    pointer,
    command,
  )

  expectCollapsedBattleToIgnoreTouch(scene, enemyPoint, pointer, command)
  environment.runFrame(540)

  tapProjectedCell(scene, project(moveCell))
  expect(pointer).toHaveBeenLastCalledWith(moveCell.x, moveCell.y, 0)
  tapProjectedCell(scene, enemyPoint)
  expect(command.mock.calls.filter(([category]) => category === 14)).toEqual([
    [14, 4, enemyCell.hex, 0, 0, 0],
  ])
})
