import { beforeEach, expect, test, vi } from 'vitest'
import { battlePresses, inspectStackPress } from '../../web/battle-presses.mjs'
import { battleCapabilities } from '../../web/battle-phase.mjs'
import { orderCodes } from '../../web/engine/order-codes.mjs'

import { required } from '../../src/browser/required-value.mts'
import { requireFixture } from './node-fixture.mts'

import type {
  BattlePressOptions,
  BattlePressState,
} from '../../src/browser/battle-presses.mts'
import type { BattlePoint } from '../../src/browser/battle-state.mjs'

const place = { x: 300, y: 322 }
const ready = {
  mode: 'battle',
  canAct: true,
  manualControl: true,
  round: 1,
  activeStack: 1,
  canAutoCombat: true,
  heroHasSpellbook: true,
}
const aiming = { ...ready, spellTargeting: true, canCancelSpell: true }
const tactics = { ...ready, tacticsMode: true, canEndTactics: true }
const scene: {
  state?: BattlePressState
  selected?: BattlePoint | null
  choice?: string
  cancelling?: boolean
  autoPending?: boolean
  options?: BattlePressOptions
} = {}
const calls: unknown[][] = []

beforeEach(() => {
  calls.length = 0

  const record =
    (name: string) =>
    (...values: unknown[]): void => {
      calls.push([name, ...values])
    }

  Object.assign(scene, {
    state: ready,
    selected: null,
    choice: '300,322',
    cancelling: false,
    autoPending: false,
  })

  const names = [
    'send',
    'notify',
    'clearSelection',
    'confirmSelection',
    'chooseTacticsPoint',
    'placeTacticsUnit',
    'choosePoint',
    'cancelSpell',
    'takeStance',
    'requestAutoCombat',
    'closeSheet',
    'showInspection',
  ]

  scene.options = {
    ...requireFixture(
      Object.fromEntries(names.map((name) => [name, record(name)])),
      'battlePresses',
    ),
    getState: () => required(scene.state, 'battle state'),
    getCapabilities: () =>
      battleCapabilities(required(scene.state, 'battle state')),
    getSelected: () => {
      if (scene.selected === undefined) {
        throw new Error('Uninitialized selection')
      }

      return scene.selected
    },
    isCancellingSpell: () => required(scene.cancelling, 'cancellation'),
    isAutoCombatPending: () => required(scene.autoPending, 'auto combat'),
    picker: {
      show: record('show'),
      close: record('close'),
      getChoice: () => scene.choice,
    },
  }
})

function press(
  name: string,
  changes:
    | Omit<typeof scene, 'options'>
    | {
        state: typeof ready & {
          battleCells: (BattlePoint & { hex: undefined; actionLabel: string })[]
        }
      } = {},
): unknown[][] {
  Object.assign(scene, changes)
  calls.length = 0
  required(
    battlePresses(required(scene.options, 'battle options'))[name],
    'battle command',
  )()

  return [...calls]
}

test('opens the magic of the hero or explains why it cannot', () => {
  const { aimSpell } = orderCodes

  expect(press('battle-magic')).toEqual([['send', aimSpell, 0]])
  expect(press('battle-magic', { state: aiming })).toEqual([['cancelSpell']])
  expect(press('battle-magic', { state: { ...ready, canAct: false } })).toEqual(
    [],
  )

  const refusal = [['notify', 'Your hero cannot cast a spell right now.']]

  expect(
    press('battle-magic', { state: { ...ready, heroCanCast: false } }),
  ).toEqual(refusal)
  expect(
    press('battle-magic', { state: { ...ready, heroHasSpellbook: false } }),
  ).toEqual(refusal)
})

test('casts the hero spell or the creature ability', () => {
  const { aimSpell } = orderCodes

  expect(press('cast-hero-spell')).toEqual([
    ['closeSheet'],
    ['send', aimSpell, 0],
  ])
  expect(press('cast-creature-ability')).toEqual([
    ['closeSheet'],
    ['send', aimSpell, 1],
  ])
  expect(
    press('cast-hero-spell', { state: { ...ready, canAct: false } }),
  ).toEqual([])
})

test('asks for the automatic combat once', () => {
  expect(press('battle-auto')).toEqual([['requestAutoCombat', true]])
  expect(press('battle-auto', { autoPending: true })).toEqual([])
  expect(press('battle-auto', { state: aiming })).toEqual([
    ['cancelSpell', orderCodes.setAutoCombat, 1],
  ])
})

test('retreats only when the engine allows it', () => {
  const { retreat } = orderCodes

  expect(press('battle-retreat')).toEqual([['closeSheet'], ['send', retreat]])
  expect(
    press('battle-retreat', { state: { ...aiming, canRetreat: true } }),
  ).toEqual([['cancelSpell', retreat]])
  expect(
    press('battle-retreat', { state: { ...ready, canRetreat: false } }),
  ).toEqual([])
  expect(
    press('battle-retreat', { state: { ...ready, canAct: false } }),
  ).toEqual([])
})

test('waits and defends after a cancelled spell', () => {
  const { waitInBattle, defendInBattle } = orderCodes

  expect(press('wait')).toEqual([['takeStance', waitInBattle]])
  expect(press('defend')).toEqual([['takeStance', defendInBattle]])
  expect(press('defend', { state: aiming })).toEqual([
    ['cancelSpell', defendInBattle],
  ])
})

test('lists the targets and uses the chosen one', () => {
  expect(press('targets')).toEqual([['show', 'enemies']])
  expect(press('battle-enemies')).toEqual([['show', 'enemies']])
  expect(press('battle-allies')).toEqual([['show', 'allies']])
  expect(press('target-picker-back')).toEqual([['close']])
  expect(press('target-picker-confirm')).toEqual([
    ['close'],
    ['choosePoint', place],
  ])
  expect(press('target-picker-confirm', { state: tactics })).toEqual([
    ['close'],
    ['chooseTacticsPoint', place],
  ])
  expect(press('target-picker-confirm', { choice: '' })).toEqual([['close']])
})

test('confirms the selected move, attack or spell', () => {
  const cell = { ...place, hex: 42, actionLabel: 'Move' }
  const state = { ...ready, battleCells: [cell] }

  expect(press('battle-action', { state })).toEqual([])
  expect(press('battle-action', { selected: place })).toEqual([
    ['confirmSelection', place],
    ['send', orderCodes.aimSpell, 4, 42],
  ])
  expect(
    press('battle-action', {
      state: { ...state, battleCells: [{ ...cell, hex: undefined }] },
    }),
  ).toEqual([
    ['confirmSelection', place],
    ['send', orderCodes.aimSpell, 4],
  ])
  expect(press('battle-action', { cancelling: true })).toEqual([])
  expect(press('battle-action', { cancelling: false, state: ready })).toEqual(
    [],
  )
  expect(press('battle-action', { state: aiming })).toEqual([['cancelSpell']])
})

test('places a unit during the tactics phase', () => {
  const unit = { ...place, stackId: 3, count: 1 }

  expect(press('target', { selected: place })).toEqual([])
  expect(press('target', { state: tactics })).toEqual([
    ['placeTacticsUnit', place],
  ])
  expect(
    press('target', { state: { ...tactics, battleUnits: [unit] } }),
  ).toEqual([])

  const battleUnits = [{ ...unit, enemy: true }]

  expect(press('target', { state: { ...tactics, battleUnits } })).toEqual([
    ['placeTacticsUnit', place],
  ])
  expect(press('target', { cancelling: true })).toEqual([])
  expect(press('target', { cancelling: false, selected: null })).toEqual([])
})

test('ends the tactics phase or changes stack', () => {
  expect(press('end-tactics')).toEqual([])
  expect(press('end-tactics', { state: tactics })).toEqual([
    ['clearSelection'],
    ['send', orderCodes.endTactics],
  ])
  expect(press('next-tactics')).toEqual([
    ['clearSelection'],
    ['send', orderCodes.selectNextTacticsStack],
  ])
  expect(press('tactic-units')).toEqual([['show', 'allies']])
})

test('inspects only a living stack that is in the battle', () => {
  const send = vi.fn()
  const state = {
    ...ready,
    battleUnits: [{ ...place, stackId: 3, count: 1 }],
  }
  const [name, inspect] = inspectStackPress({ getState: () => state, send })

  expect(name).toBe('inspectStack')

  inspect('4')
  inspect('3')

  expect(send).toHaveBeenCalledExactlyOnceWith(orderCodes.inspectBattleStack, 3)

  state.canAct = false
  inspect('3')

  expect(send).toHaveBeenCalledOnce()
  expect(press('battle-inspect')).toEqual([['showInspection']])
  expect(press('battle-inspect', { state })).toEqual([])
})
