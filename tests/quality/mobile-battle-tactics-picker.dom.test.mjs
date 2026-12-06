import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import { buildRichBattleState } from './mobile-battle-fixtures.mjs'
import { openBattleSurface } from './mobile-battle-surface-fixtures.mjs'
import { installMobileEnv, sendState } from './mobile-fixtures.mjs'

let environment
let root

beforeAll(async () => {
  vi.useFakeTimers()
  environment = installMobileEnv({ language: 'en' })
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
})

afterAll(() => {
  vi.clearAllTimers()
  vi.useRealTimers()
  installScreenComponents().dispose()
  environment.restore()
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

it('selects a troop for tactics through both native roster controls', () => {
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

  root.querySelector('[data-ui="tactic-units"]').click()
  const select = root.querySelector('[data-target-select]')
  select.value = `${pikeman.x},${pikeman.y}`
  select.dispatchEvent(new Event('change', { bubbles: true }))
  expect(pointer.mock.calls.every((call) => call[2] === 0)).toBe(true)
  pointer.mockClear()
  root.querySelector('[data-ui="target-picker-confirm"]').click()
  expect(pointer).toHaveBeenCalledExactlyOnceWith(pikeman.x, pikeman.y, 1)
  expect(root.dataset.targetPicker).toBeUndefined()

  pointer.mockClear()
  const archerCard = root.querySelector(
    `[data-battle-target="${archer.x},${archer.y}"]`,
  )
  expect(archerCard.textContent).toContain(archer.name)
  archerCard.click()
  expect(pointer).toHaveBeenCalledExactlyOnceWith(archer.x, archer.y, 1)
  expect(root.dataset.targetPicker).toBeUndefined()
  expect(command).not.toHaveBeenCalled()
})

it('keeps tactics confirmation disabled until the native roster arrives', () => {
  const battle = buildRichBattleState({
    round: 0,
    tacticsMode: true,
    canEndTactics: true,
  })
  const withoutRoster = { ...battle, activeUnit: null, battleUnits: undefined }
  openBattleSurface(environment, root, 'landscape', withoutRoster)
  root.querySelector('[data-ui="tactic-units"]').click()
  const confirmation = () =>
    root.querySelector('[data-ui="target-picker-confirm"]')
  expect(confirmation().textContent).toBe('No target')
  expect(confirmation().disabled).toBe(true)
  confirmation().click()
  const pointer = environment.runtime._vcmiMobilePointer
  expect(pointer).not.toHaveBeenCalled()

  sendState(battle, environment)
  expect(confirmation().disabled).toBe(false)
  expect(confirmation().textContent).toContain(battle.activeUnit.name)
  pointer.mockClear()
  confirmation().click()
  expect(pointer).toHaveBeenCalledExactlyOnceWith(
    battle.activeUnit.x,
    battle.activeUnit.y,
    1,
  )
})

it('refreshes inspection rights and removes defeated stacks while the sheet is open', () => {
  const battle = buildRichBattleState()
  openBattleSurface(environment, root, 'landscape', battle)
  const inspect = (stackId) =>
    root.querySelector(`[data-inspect-stack="${stackId}"]`)
  root.querySelector('[data-ui="battle-inspect"]').click()
  const defeated = inspect(2)
  expect(defeated.disabled).toBe(false)

  const remaining = battle.battleUnits.filter((unit) => unit.stackId !== 2)
  sendState({ ...battle, canAct: false, battleUnits: remaining }, environment)
  expect(root.dataset.sheet).toBe('battle-inspection')
  expect(inspect(2)).toBeNull()
  expect(defeated.isConnected).toBe(false)
  expect(inspect(1).disabled).toBe(true)
  defeated.click()
  inspect(1).click()
  const command = environment.runtime._vcmiMobileCommand
  expect(command).not.toHaveBeenCalled()

  sendState({ ...battle, battleUnits: remaining }, environment)
  inspect(1).click()
  expect(command).toHaveBeenCalledExactlyOnceWith(114, 1, 0, 0, 0, 0)
})

it('previews a melee target and waits for confirmation after the target picker closes', () => {
  const battle = buildRichBattleState()
  const melee = { ...battle.activeUnit, name: 'Swordsman', shooter: false }
  const [, enemy, blockedEnemy] = battle.battleUnits
  openBattleSurface(environment, root, 'landscape', {
    ...battle,
    activeUnit: melee,
    battleUnits: [melee, enemy, blockedEnemy],
  })
  const command = environment.runtime._vcmiMobileCommand
  root.querySelector('[data-ui="targets"]').click()
  const picker = root.querySelector('[data-ui="target-picker-confirm"]')
  expect(picker.textContent).toContain(enemy.name)
  root.querySelector('[data-ui="target-picker-back"]').click()
  expect(root.dataset.targetPicker).toBeUndefined()
  expect(root.querySelector('.battle-selection').textContent).toBe(
    'Melee attack · Confirm to strike.',
  )
  expect(command).not.toHaveBeenCalled()
  root.querySelector('[data-ui="battle-action"]').click()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 4, 25, 0, 0, 0)
})
