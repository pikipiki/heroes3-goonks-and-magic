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

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv()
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
