import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import {
  battleOneClick,
  setBattleOneClick,
} from '../../web/battle-preferences.mjs'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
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

it('uses the precision arrows to refine a tapped destination before issuing the move', () => {
  const previousPreference = battleOneClick()
  setBattleOneClick(false)
  try {
    const startingCell = {
      hex: 23,
      x: 234,
      y: 280,
      reachable: true,
      actionLabel: 'Move',
    }
    const nextCell = {
      hex: 24,
      x: 278,
      y: 280,
      reachable: true,
      actionLabel: 'Move',
    }
    const battle = buildRichBattleState({
      battleCells: [startingCell, nextCell],
    })
    const surface = openBattleSurface(env, root, 'landscape', battle)
    const { _vcmiMobileCommand: command, _vcmiMobilePointer: pointer } =
      env.runtime
    surface.setPointerCapture = vi.fn()
    tapBattleCell(env, surface, startingCell)
    expect(pointer).toHaveBeenLastCalledWith(234, 280, 0)
    expect(command).not.toHaveBeenCalled()

    const rightArrow = root.querySelector('[data-battle-step="44,0"]')
    expect(rightArrow.disabled).toBe(false)
    rightArrow.click()
    expect(pointer).toHaveBeenLastCalledWith(278, 280, 0)
    root.querySelector('.mobile-nav [data-ui="battle-action"]').click()
    expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, 24, 0, 0, 0)
  } finally {
    setBattleOneClick(previousPreference)
  }
})

it('clears the pending destination when direct movement is enabled during battle', () => {
  const previousPreference = battleOneClick()
  setBattleOneClick(false)
  try {
    const cell = {
      hex: 23,
      x: 234,
      y: 280,
      reachable: true,
      actionLabel: 'Move',
    }
    const battle = buildRichBattleState({ battleCells: [cell] })
    const surface = openBattleSurface(env, root, 'landscape', battle)
    surface.setPointerCapture = vi.fn()
    const command = env.runtime._vcmiMobileCommand
    const precision = root.querySelector('.battle-precision')
    const move = () =>
      root.querySelector('.mobile-nav [data-ui="battle-action"]')
    tapBattleCell(env, surface, cell)
    expect(precision.hidden).toBe(false)
    expect(move().disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()

    setBattleOneClick(true)
    expect(precision.hidden).toBe(true)
    expect(move().disabled).toBe(true)
    expect(command).not.toHaveBeenCalled()
    tapBattleCell(env, surface, cell)
    expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, cell.hex, 0, 0, 0)
  } finally {
    setBattleOneClick(previousPreference)
  }
})

it('lets the catapult select a wall from the native siege cells outside the troop list', () => {
  vi.advanceTimersByTime(600)
  const battle = buildRichBattleState()
  const catapult = {
    ...battle.activeUnit,
    key: 'core:catapult',
    name: 'Catapulte',
  }
  const wallTarget = {
    x: 542,
    y: 280,
    hex: 28,
    actionLabel: 'Attack',
    siegeTarget: true,
  }
  openBattleSurface(env, root, 'landscape', {
    ...battle,
    activeUnit: catapult,
    battleUnits: [catapult, ...battle.battleUnits.slice(1)],
    battleCells: [wallTarget],
  })
  expect(root.querySelector('.battle-selection').textContent).toContain(
    'Choisis une section de rempart',
  )
  expect(root.querySelector('.battle-unit-list .siege-target-icon')).toBeNull()
  root.querySelector('[data-ui="targets"]').click()
  expect(root.querySelector('[data-target-select]').value).toBe('542,280')
  const confirm = root.querySelector('[data-ui="target-picker-confirm"]')
  expect(confirm.querySelector('.siege-target-icon')).not.toBeNull()
  expect(env.runtime._vcmiMobileCommand).not.toHaveBeenCalled()
  confirm.click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledExactlyOnceWith(
    14,
    4,
    wallTarget.hex,
    0,
    0,
    0,
  )
})

it('can issue a tactical placement while the engine has not sent a unit roster', () => {
  vi.advanceTimersByTime(700)
  const snapshot = buildRichBattleState({
    tacticsMode: true,
    canEndTactics: true,
    battleUnits: undefined,
  })
  const surface = openBattleSurface(env, root, 'landscape', snapshot)
  const pointer = env.runtime._vcmiMobilePointer
  surface.setPointerCapture = vi.fn()
  tapBattleCell(env, surface, { x: 234, y: 280 })
  const target = root.querySelector('[data-ui="target"]')
  expect(target.disabled).toBe(false)
  target.click()
  expect(pointer.mock.calls).toEqual([
    [234, 280, 0],
    [234, 280, 1],
  ])
})
