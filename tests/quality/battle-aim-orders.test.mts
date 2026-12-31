import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { battleAim } from '../../generated/web/battle-aim.mjs'
import { chooseBattlePoint } from '../../generated/web/battle-point-choice.mjs'
import { battleCapabilities } from '../../generated/web/battle-phase.mjs'
import { setSpellOneClick } from '../../generated/web/battle-preferences.mjs'
import { battlePresses } from '../../generated/web/battle-presses.mjs'
import { wordingFor } from '../../generated/web/scene-action.mjs'

import type { BattleCapabilities } from '../../src/browser/battle-phase.mts'
import type {
  BattlePoint,
  BattleState,
} from '../../src/browser/battle-state.mts'
import type * as Actions from '../../src/browser/battle-scene-actions.mts'
import type { SendOrder } from '../../src/browser/engine/order-codes.mts'
import type * as Selections from '../../src/browser/mobile-battle-selection.mts'
import type { SelectMobileBattlePoint } from '../../src/browser/mobile-battle-selection.types.mts'
import type * as Layouts from '../../src/browser/mobile-layout.mts'

const { battleHex } = await vi.importActual<typeof Layouts>(
  '../../generated/web/mobile-layout.mjs',
)

const { createMobileBattleSelection } = await vi.importActual<
  typeof Selections
>('../../generated/web/mobile-battle-selection.mjs')

const { battleActions } = await vi.importActual<typeof Actions>(
  '../../generated/web/battle-scene-actions.mjs',
)

vi.mock('../../generated/web/engine/engine-gate.mjs', () => ({
  sendPointer: vi.fn(),
}))

const ENEMY_PLACE = { x: 300, y: 322 }
const ELSEWHERE = { x: 700, y: 490 }
const STATE = {
  mode: 'battle',
  activeStack: 1,
  battleUnits: [
    { stackId: 1, x: 100, y: 322, occupied: [1] },
    { ...ENEMY_PLACE, stackId: 7, occupied: [7], enemy: true },
  ],
  battleCells: [{ ...ENEMY_PLACE, hex: 7, actionLabel: 'Shoot' }],
}

const SPELL_PHASE = {
  mode: 'battle',
  spellTargeting: true,
  round: 1,
  canAct: true,
  manualControl: true,
}

function storageOf(values: Map<string, string>): object {
  function getItem(name: string): string | null {
    return values.get(name) ?? null
  }

  function setItem(name: string, value: string): void {
    values.set(name, value)
  }

  return { getItem, setItem }
}

beforeEach(() => {
  const saved = new Map<string, string>()

  vi.stubGlobal('localStorage', storageOf(saved))
  battleAim.follow(STATE, null)
})

afterEach(() => {
  battleAim.rest()
  vi.unstubAllGlobals()
})

function choose(point: object, tactics = false, oneClick = false): unknown {
  return chooseBattlePoint({
    state: STATE,
    capabilities: { move: true, tactics },
    point,
    previous: null,
    vertical: true,
    oneClick,
  })
}

it('strikes at the first tap with the one tap setting', () => {
  expect(choose(ENEMY_PLACE, false, true)).toMatchObject({
    kind: 'ordered',
    hex: 7,
  })
})

it('aims a wall first, then shoots at it', () => {
  const point = battleHex({ x: 500, y: 322 }) ?? ENEMY_PLACE
  const wall = { ...point, hex: 9, siegeTarget: 1, actionLabel: 'Attack' }
  const state = { ...STATE, battleCells: [...STATE.battleCells, wall] }
  const view = {
    state,
    capabilities: { move: true, tactics: false },
    point,
    previous: null,
    vertical: true,
    oneClick: false,
  }

  battleAim.follow(state, null)

  expect(chooseBattlePoint(view)).toMatchObject({
    kind: 'selected',
    moving: false,
  })

  battleAim.follow(state, point)

  expect(chooseBattlePoint(view)).toMatchObject({ kind: 'ordered' })

  battleAim.follow(state, null)

  expect(chooseBattlePoint({ ...view, oneClick: true })).toMatchObject({
    kind: 'ordered',
  })
})

it('aims a spell first, then casts it, unless one tap is chosen', () => {
  const cells = [{ ...ENEMY_PLACE, hex: 7, spellTarget: true }]
  const state = { ...STATE, spellTargeting: true, battleCells: cells }
  const view = {
    state,
    capabilities: { move: true, tactics: false },
    point: ENEMY_PLACE,
    previous: null,
    vertical: true,
    oneClick: false,
  }

  battleAim.follow(state, null)

  expect(chooseBattlePoint(view)).toEqual({
    kind: 'aimed',
    point: ENEMY_PLACE,
    notice: 'Tap the target again, or Confirm, to cast the spell.',
  })

  battleAim.follow(state, ENEMY_PLACE)

  expect(chooseBattlePoint(view)).toMatchObject({
    kind: 'ordered',
    order: 'spell',
  })

  battleAim.follow(state, null)
  setSpellOneClick(true)

  expect(chooseBattlePoint(view)).toMatchObject({ order: 'spell' })
})

it('aims before it strikes', () => {
  expect(choose(ENEMY_PLACE)).toEqual({ kind: 'aimed', point: ENEMY_PLACE })

  battleAim.follow(STATE, ENEMY_PLACE)

  expect(choose(ENEMY_PLACE)).toMatchObject({ kind: 'ordered', hex: 7 })
  expect(choose(ELSEWHERE)).toEqual({ kind: 'aimed', point: null })
})

it('does not aim while the troops take their places', () => {
  battleAim.follow(STATE, ENEMY_PLACE)

  expect(choose(ENEMY_PLACE, true)).not.toMatchObject({ kind: 'aimed' })
})

it('cancels only what is aimed', () => {
  const choosePoint = vi.fn()
  const cancel = battlePresses({ choosePoint, picker: {} })['battle-aim-cancel']

  cancel()

  expect(choosePoint).not.toHaveBeenCalled()

  battleAim.follow(STATE, ENEMY_PLACE)
  cancel()

  expect(choosePoint).toHaveBeenCalledWith({ x: 0, y: 0 })
})

function capabilities(): BattleCapabilities {
  return battleCapabilities(SPELL_PHASE)
}

function spellPending(): boolean {
  return false
}

function vertical(): boolean {
  return true
}

function selectionFor(
  state: BattleState,
  shown: { point: BattlePoint | null; isMoving: boolean },
  command: SendOrder,
): SelectMobileBattlePoint {
  const ignore = vi.fn()

  function current(): BattleState {
    return state
  }

  function getPrevious(): BattlePoint | null {
    return shown.isMoving ? shown.point : null
  }

  function setSelection(point: BattlePoint | null): void {
    shown.point = point
  }

  function setMoving(isMoving: boolean): void {
    shown.isMoving = isMoving
  }

  return createMobileBattleSelection({
    current,
    capabilities,
    getPrevious,
    setSelection,
    setMoving,
    spellPending,
    vertical,
    confirm: ignore,
    pointer: ignore,
    command,
    notify: ignore,
    renderPanel: ignore,
    renderControls: ignore,
  })
}

it('sends the spell at the second tap, through the real selection', () => {
  const cells = [{ ...ENEMY_PLACE, hex: 7, spellTarget: true }]
  const state = { ...STATE, spellTargeting: true, battleCells: cells }
  const command = vi.fn()
  const shown = { point: null, isMoving: false }
  const select = selectionFor(state, shown, command)

  battleAim.follow(state, null)
  select(ENEMY_PLACE)

  expect(command).not.toHaveBeenCalled()

  battleAim.follow(state, shown.point)
  select({ x: ENEMY_PLACE.x + 18, y: ENEMY_PLACE.y + 9 })

  expect(command).toHaveBeenCalledExactlyOnceWith(14, 3, 7)
})

it('aims the spell at another troop instead of casting it', () => {
  const near = { ...ENEMY_PLACE, hex: 7, spellTarget: true }
  const cells = [near, { ...ELSEWHERE, hex: 9, spellTarget: true }]
  const state = { ...STATE, spellTargeting: true, battleCells: cells }
  const command = vi.fn()
  const shown = { point: null, isMoving: false }
  const select = selectionFor(state, shown, command)

  battleAim.follow(state, ENEMY_PLACE)
  select(ELSEWHERE)

  expect(command).not.toHaveBeenCalled()
  expect(shown.point).toEqual(ELSEWHERE)
})

it('confirms the aimed spell with its own button', () => {
  const cells = [{ ...ENEMY_PLACE, hex: 7, spellTarget: true }]
  const state = { ...STATE, ...SPELL_PHASE, battleCells: cells }
  const view = {
    state,
    capabilities: battleCapabilities(state),
    selectedPoint: null,
    spellPending: false,
    wording: wordingFor(false),
  }

  battleAim.follow(state, null)

  expect(battleActions(view)).toMatchObject([
    { label: 'Cancel spell' },
    { label: 'Targets' },
    { label: 'Confirm', disabled: true },
  ])
  expect(
    battleActions({ ...view, selectedPoint: ENEMY_PLACE }).at(-1),
  ).toMatchObject({ action: 'battle-spell-confirm', disabled: false })

  setSpellOneClick(true)

  expect(battleActions(view)).toHaveLength(6)
})

it('presses the confirm button only while a spell is aimed', () => {
  const choosePoint = vi.fn()
  const getSelected = vi.fn().mockReturnValue(ENEMY_PLACE)
  const getState = vi.fn().mockReturnValueOnce(STATE)
  const options = { choosePoint, picker: {}, getSelected, getState }
  const presses = battlePresses(options)

  presses['battle-spell-confirm']()

  expect(choosePoint).not.toHaveBeenCalled()

  getState.mockReturnValueOnce(SPELL_PHASE)
  presses['battle-spell-confirm']()

  expect(choosePoint).toHaveBeenCalledWith(ENEMY_PLACE)
})
