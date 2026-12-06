import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { installScreenComponents } from '../../web/ui/components.mjs'
import {
  installMobileEnv,
  sendState,
  setElementSize,
} from './mobile-fixtures.mjs'

let env
let root

beforeAll(async () => {
  vi.useFakeTimers()
  env = installMobileEnv({ language: 'fr' })
  await import('../../web/mobile.mjs')
  root = document.querySelector('#mobile-app')
  setElementSize(root, 844, 390)
  setElementSize(root.querySelector('.mobile-top'), 844, 48)
  setElementSize(root.querySelector('.mobile-nav'), 844, 56, 334, 0)
  setElementSize(root.querySelector('#mobile-scene'), 600, 320, 48, 0)
  setElementSize(root.querySelector('#mobile-overview'), 240, 112, 48, 0)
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

it('opens town services for the buildings confirmed by the engine', () => {
  sendState(
    {
      mode: 'town',
      turn: true,
      townName: 'Steadwick',
      townFaction: 'core:castle',
      armyTownId: 1,
      buildings: [
        { id: 1, key: 'core:tavern', name: 'Taverne', built: true },
        { id: 2, key: 'core:mageGuild1', name: 'Guilde 1', built: true },
        { id: 3, key: 'core:marketplace', name: 'Marché', built: false },
        { id: 4, key: 'core:blacksmith', name: 'Forge', built: true },
        { id: 5, key: 'core:mageGuild2', name: 'Guilde 2', built: true },
        { id: 6, key: 'core:mageGuild3', name: 'Guilde 3', built: false },
      ],
      townWarMachine: { name: 'Baliste' },
      recruits: [{ level: 1, id: 1, name: 'Piquier' }],
    },
    env,
  )
  vi.advanceTimersByTime(400)
  env.runFrame(450)
  env.runFrame(470)

  root.querySelector('[data-ui="town-fort"]').click()
  root.querySelector('[data-ui="town-guild"]').click()
  root.querySelector('[data-ui="town-market"]').click()
  root.querySelector('[data-ui="recruit-heroes"]').click()
  root.querySelector('[data-ui="town-blacksmith"]').click()
  root.querySelector('[data-ui="town-view"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(54, 0, 0, 0, 0, 0)
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(39, 1, 0, 0, 0, 0)
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(39, 4, 0, 0, 0, 0)
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(39, 5, 0, 0, 0, 0)
  for (const unavailableBuilding of [2, 3, 6]) {
    expect(env.runtime._vcmiMobileCommand).not.toHaveBeenCalledWith(
      39,
      unavailableBuilding,
      0,
      0,
      0,
      0,
    )
  }
})

it('handles recruitment, online lobby and dialog controls', () => {
  sendState(
    {
      mode: 'recruit',
      turn: true,
      recruitAmount: 3,
      recruitMaximum: 10,
      recruitUnit: {
        id: 1,
        name: 'Piquier',
        description: 'Infanterie de base.',
      },
    },
    env,
  )
  const numberInput = root.querySelector('#recruit-number')
  expect(root.querySelector('.recruit-choices')).toBeNull()
  numberInput.value = '5'
  numberInput.dispatchEvent(new Event('input'))
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(31, 5, 0, 0, 0, 0)
  root.querySelector('[data-ui="confirm-recruit"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(32, 0, 0, 0, 0, 0)
  root.querySelector('[data-ui="max-recruit"]').click()
  root.querySelector('[data-ui="cancel-recruit"]').click()

  sendState({ mode: 'town', turn: true, townName: 'Steadwick' }, env)
  expect(root.querySelector('.recruit-choices')).toBeNull()
  expect(root.querySelector('#recruit-number')).toBe(numberInput)

  sendState({
    mode: 'online-lobby',
    onlineCanCreate: true,
    onlineInvitation: 'Bob',
  })
  root.querySelector('[data-ui="online-create"]').click()
  root.querySelector('[data-ui="online-invitation"]').click()

  sendState({
    mode: 'online-lobby',
    onlineMatch: true,
    onlineHost: true,
    onlineRoomLimit: true,
    selectedMap: 'Duel',
    onlineTurnMinutes: 1,
  })
  root.querySelector('[data-ui="online-timer"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(79, 2, 0, 0, 0, 0)

  sendState({ mode: 'market' }, env)
  root.querySelector('[data-ui="market-back"]').click()
  sendState({ mode: 'dialog', dialogKind: 'commander-level-up' }, env)
  root.querySelector('[data-ui="accept"]').click()
})

const sampleAlly = {
  stackId: 1,
  id: 1,
  name: 'Archer',
  count: 12,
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
  spellEffects: [{ name: 'Hâte', turns: 2 }],
}

const sampleEnemy = {
  stackId: 2,
  id: 2,
  name: 'Gobelin',
  count: 20,
  enemy: true,
  x: 620,
  y: 260,
  attack: 4,
  defense: 2,
  damageMin: 1,
  damageMax: 2,
  speed: 5,
  currentHealth: 5,
  maximumHealth: 5,
  canShootAt: true,
  canMeleeAt: false,
}

const sampleBattleState = {
  mode: 'battle',
  turn: true,
  round: 1,
  canAct: true,
  canWait: true,
  canRetreat: true,
  heroHasSpellbook: true,
  heroCanCast: true,
  activeStack: 1,
  activeUnit: sampleAlly,
  battleUnits: [sampleAlly, sampleEnemy],
  battleCells: [
    { hex: 20, x: 248, y: 260, reachable: true, actionLabel: 'Move' },
    { hex: 25, x: 620, y: 260, reachable: false, actionLabel: 'Shoot' },
  ],
}

it('handles battle tactics, combat panel, target picker, inspection and stances', () => {
  sendState(
    { ...sampleBattleState, tacticsMode: true, canEndTactics: true },
    env,
  )
  root.querySelector('[data-ui="next-tactics"]').click()
  root.querySelector('[data-ui="end-tactics"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(35, 0, 0, 0, 0, 0)

  sendState(sampleBattleState, env)
  expect(root.querySelector('.battle-turn').textContent).toBe('Archer')

  root.querySelector('[data-ui="targets"]').click()
  expect(root.dataset.targetPicker).toBe('true')
  root.querySelector('[data-ui="battle-allies"]').click()
  root.querySelector('[data-ui="battle-enemies"]').click()
  root.querySelector('[data-ui="target-picker-confirm"]').click()

  root.querySelector('[data-ui="battle-inspect"]').click()
  expect(root.dataset.sheet).toBe('battle-inspection')
  root.querySelector('[data-ui="close-sheet"]').click()

  root.querySelector('[data-ui="battle-magic"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(14, 0, 0, 0, 0, 0)
  root.querySelector('[data-ui="wait"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(12, 1, 1, 0, 0, 0)
  root.querySelector('[data-ui="defend"]').click()
  expect(env.runtime._vcmiMobileCommand).toHaveBeenCalledWith(13, 1, 1, 0, 0, 0)
  root.querySelector('[data-ui="battle-auto"]').click()
  root.querySelector('[data-ui="battle-view"]').click()

  sendState({
    ...sampleBattleState,
    spellTargeting: true,
    selectedSpell: 'Éclair',
    battleCells: [{ hex: 25, x: 620, y: 260, spellTarget: true }],
  })
  root.querySelector('[data-ui="battle-magic"]').click()
  root.querySelector('[data-ui="battle-retreat"]').click()
})

it('waits for spell cancellation and native readiness before switching to autocombat', () => {
  sendState({ mode: 'map', turn: false }, env)
  const command = env.runtime._vcmiMobileCommand
  const manualBattle = { ...sampleBattleState, autoCombat: false }
  const spellBattle = { ...manualBattle, spellTargeting: true }
  sendState(spellBattle, env)
  command.mockClear()

  root.querySelector('[data-ui="battle-auto"]').click()
  expect(command.mock.calls).toEqual([[14, 2, 0, 0, 0, 0]])
  expect(root.querySelector('[data-ui="battle-auto"]').disabled).toBe(true)
  expect(
    root.querySelector('[data-ui="battle-auto"]').getAttribute('aria-busy'),
  ).toBe('true')

  sendState({ ...spellBattle, canAutoCombat: true }, env)
  sendState(manualBattle, env)
  expect(command).toHaveBeenCalledTimes(1)

  const readyBattle = { ...manualBattle, canAutoCombat: true }
  sendState(readyBattle, env)
  expect(command.mock.calls).toEqual([
    [14, 2, 0, 0, 0, 0],
    [44, 1, 0, 0, 0, 0],
  ])

  sendState({ ...readyBattle, autoCombat: true }, env)
  const autoButton = root.querySelector('[data-ui="battle-auto"]')
  expect(autoButton.getAttribute('aria-busy')).toBe('false')
  expect(autoButton.getAttribute('aria-pressed')).toBe('true')
  autoButton.click()
  expect(command).toHaveBeenLastCalledWith(44, 0, 0, 0, 0, 0)
  sendState(readyBattle, env)
})

it('blocks an invalid spell selection and confirms a legal target without duplicating the command', () => {
  vi.advanceTimersByTime(600)
  sendState({ mode: 'map', turn: true }, env)
  const command = env.runtime._vcmiMobileCommand
  const confirmTarget = () =>
    root.querySelector('[data-ui="target-picker-confirm"]')
  const unavailable = {
    ...sampleBattleState,
    spellTargeting: true,
    selectedSpell: 'Projectile magique',
    battleCells: [
      { hex: 12, x: sampleAlly.x, y: sampleAlly.y, spellTarget: false },
      { hex: 25, x: sampleEnemy.x, y: sampleEnemy.y, spellTarget: false },
    ],
  }
  sendState(unavailable, env)
  root.querySelector('[data-ui="targets"]').click()
  expect(confirmTarget().disabled).toBe(true)
  command.mockClear()
  confirmTarget().click()
  expect(command).not.toHaveBeenCalled()
  expect(root.dataset.targetPicker).toBe('true')

  sendState(
    {
      ...unavailable,
      battleCells: [
        unavailable.battleCells[0],
        { ...unavailable.battleCells[1], spellTarget: true },
      ],
    },
    env,
  )
  expect(confirmTarget().disabled).toBe(true)
  const targetSelect = root.querySelector('[data-target-select]')
  targetSelect.value = '620,260'
  targetSelect.dispatchEvent(new Event('change', { bubbles: true }))
  expect(confirmTarget().disabled).toBe(false)
  expect(root.querySelector('[data-target-select]').value).toBe('620,260')
  const legalConfirmation = confirmTarget()
  legalConfirmation.click()
  legalConfirmation.click()
  expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, 25, 0, 0, 0)
  expect(root.dataset.targetPicker).toBeUndefined()
})

it('discards a queued stance when a spell cancellation crosses a round boundary', () => {
  const manualBattle = { ...sampleBattleState, round: 3 }
  sendState({ ...manualBattle, spellTargeting: true }, env)
  const command = env.runtime._vcmiMobileCommand
  command.mockClear()

  root.querySelector('[data-ui="defend"]').click()
  expect(command.mock.calls).toEqual([[14, 2, 0, 0, 0, 0]])
  expect(root.querySelector('[data-ui="defend"]').disabled).toBe(true)

  sendState({ ...manualBattle, round: 4 }, env)
  expect(command).toHaveBeenCalledTimes(1)
  root.querySelector('[data-ui="defend"]').click()
  expect(command).toHaveBeenLastCalledWith(13, 1, 4, 0, 0, 0)
})
