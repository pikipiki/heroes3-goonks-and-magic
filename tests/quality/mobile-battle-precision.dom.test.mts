import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import {
  battleOneClick,
  setBattleOneClick,
} from '../../web/battle-preferences.mjs'
import {
  battlePlayer,
  captureTouches,
  mobileScene,
  mobileShell,
} from './battle-player-fixtures.mjs'
import {
  openBattleSurface,
  tapBattleCell,
} from './mobile-battle-surface-fixtures.mjs'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mts'

let env: ReturnType<typeof installMobileEnv>
let root: ReturnType<typeof mobileShell>
let player: ReturnType<typeof battlePlayer>

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv()
  await import('../../web/mobile.mjs')
  root = mobileShell()
  player = battlePlayer()
  setElementSize(root, 844, 390)
  setElementSize(mobileScene(), 740, 330, 48, 0)
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  env.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('clears the pending destination when direct movement is enabled during battle', async () => {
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

    captureTouches(surface)

    const command = env.runtime._vcmiMobileCommand
    const move = player.action

    tapBattleCell(env, surface, cell)

    expect(move().disabled).toBe(false)
    expect(command).not.toHaveBeenCalled()

    setBattleOneClick(true)

    expect(move().disabled).toBe(true)
    expect(command).not.toHaveBeenCalled()

    tapBattleCell(env, surface, cell)

    expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, cell.hex, 0, 0, 0)
  } finally {
    setBattleOneClick(previousPreference)
  }
})

it('lets the catapult select a wall from the native siege cells outside the troop list', async () => {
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

  expect(screen.getByText(/Choisis une section de rempart/u)).toBeTruthy()

  await player.pressMore('Cibles')

  const confirm = player.targetConfirmation()

  expect(confirm.textContent).toMatch(/^◎.*1/u)
  expect(env.runtime._vcmiMobileCommand).not.toHaveBeenCalled()

  await player.user.click(confirm)

  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledExactlyOnceWith(
    14,
    4,
    wallTarget.hex,
    0,
    0,
    0,
  )
})

it('can issue a tactical placement while the engine has not sent a unit roster', async () => {
  vi.advanceTimersByTime(700)

  const snapshot = buildRichBattleState({
    tacticsMode: true,
    canEndTactics: true,
    battleUnits: undefined,
  })
  const surface = openBattleSurface(env, root, 'landscape', snapshot)
  const pointer = env.runtime._vcmiMobilePointer

  captureTouches(surface)
  tapBattleCell(env, surface, { x: 234, y: 280 })

  const target = player.button('✓ Placer')

  expect(target.disabled).toBe(false)

  await player.user.click(target)

  expect(pointer.mock.calls).toEqual([
    [234, 280, 0],
    [234, 280, 1],
  ])
})
