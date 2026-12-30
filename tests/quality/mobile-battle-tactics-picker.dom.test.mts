import { required } from '../../src/browser/required-value.mts'
import { screen } from 'storybook/test'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { battlePlayer, mobileShell } from './battle-player-fixtures.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mts'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment: ReturnType<typeof installMobileEnv>
let root: ReturnType<typeof mobileShell>
let player: ReturnType<typeof battlePlayer>

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  root = mobileShell()
  player = battlePlayer()
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('selects a troop for tactics through both native roster controls', async () => {
  const battle = buildRichBattleState({
    round: 0,
    tacticsMode: true,
    canEndTactics: true,
  })
  const archer = battle.activeUnit
  const pikeman = { ...archer, name: 'Pikeman', stackId: 6, x: 212, y: 306 }

  battle.battleUnits.push(pikeman)
  openBattleSurface(environment, root, 'landscape', battle)

  const pointer = environment.runtime._vcmiMobilePointer
  const command = environment.runtime._vcmiMobileCommand

  await player.pressMore('Army')
  await player.chooseTarget(/Pikeman/u)

  expect(pointer.mock.calls.every((call) => call[2] === 0)).toBe(true)

  pointer.mockClear()
  await player.user.click(player.targetConfirmation())

  expect(pointer).toHaveBeenCalledExactlyOnceWith(pikeman.x, pikeman.y, 1)
  expect(root.dataset.targetPicker).toBeUndefined()
  expect(command).not.toHaveBeenCalled()
})

it('keeps tactics confirmation disabled until the native roster arrives', async () => {
  const battle = buildRichBattleState({
    round: 0,
    tacticsMode: true,
    canEndTactics: true,
  })
  const withoutRoster = {
    ...battle,
    activeUnit: undefined,
    battleUnits: undefined,
  }

  openBattleSurface(environment, root, 'landscape', withoutRoster)
  await player.pressMore('Army')

  const confirmation = player.targetConfirmation

  expect(confirmation().textContent).toBe('No target')
  expect(confirmation().disabled).toBe(true)

  await player.user.click(confirmation())

  const pointer = environment.runtime._vcmiMobilePointer

  expect(pointer).not.toHaveBeenCalled()

  sendState(battle, environment)

  expect(confirmation().disabled).toBe(false)
  expect(confirmation().textContent).toContain(battle.activeUnit.name)

  pointer.mockClear()
  await player.user.click(confirmation())

  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    battle.activeUnit.x,
    battle.activeUnit.y,
    1,
  )
})

it('refreshes inspection rights and removes defeated stacks while the sheet is open', async () => {
  const battle = buildRichBattleState()

  openBattleSurface(environment, root, 'landscape', battle)

  const inspect = (stackId: number) =>
    screen
      .queryAllByRole('button')
      .find((button) => button.dataset.inspectStack === String(stackId)) ?? null

  await player.pressMore('Inspect')

  const defeated = inspect(2)

  if (!(defeated instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(defeated.disabled).toBe(false)

  const remaining = battle.battleUnits.filter((unit) => unit.stackId !== 2)

  sendState({ ...battle, canAct: false, battleUnits: remaining }, environment)

  expect(root.dataset.sheet).toBe('battle-inspection')
  expect(inspect(2)).toBeNull()
  expect(defeated.isConnected).toBe(false)

  const domFixtureElement1 = inspect(1)

  if (!(domFixtureElement1 instanceof HTMLButtonElement)) {
    throw new Error('Expected fixture element')
  }

  expect(domFixtureElement1.disabled).toBe(true)

  await player.user.click(defeated)
  await player.user.click(required(inspect(1), 'inspection button'))

  const command = environment.runtime._vcmiMobileCommand

  expect(command).not.toHaveBeenCalled()

  sendState({ ...battle, battleUnits: remaining }, environment)
  await player.user.click(required(inspect(1), 'inspection button'))

  expect(command).toHaveBeenCalledExactlyOnceWith(114, 1, 0, 0, 0, 0)
})

it('previews a melee target and waits for confirmation after the target picker closes', async () => {
  const battle = buildRichBattleState()
  const melee = { ...battle.activeUnit, name: 'Swordsman', shooter: false }
  const [, enemy, blockedEnemy] = battle.battleUnits

  openBattleSurface(environment, root, 'landscape', {
    ...battle,
    activeUnit: melee,
    battleUnits: [melee, enemy, blockedEnemy],
  })

  const command = environment.runtime._vcmiMobileCommand

  await player.pressMore('Targets')

  const picker = player.targetConfirmation()

  expect(picker.textContent).toContain(enemy.name)

  await player.press('Back')

  expect(root.dataset.targetPicker).toBeUndefined()
  expect(screen.getByText('Melee attack · Confirm to strike.')).toBeTruthy()
  expect(command).not.toHaveBeenCalled()

  await player.user.click(player.action())

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, 25, 0, 0, 0)
})
