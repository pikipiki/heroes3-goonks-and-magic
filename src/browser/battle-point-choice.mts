import { contextualBattleAction } from './battle-action.mjs'
import { battleAim } from './battle-aim.mjs'
import { spellOneClick } from './battle-preferences.mjs'
import { getLanguage } from './locale-state.mjs'
import { battleHex } from './mobile-layout.mjs'
import { spellTargetCell } from './spell-targeting.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { BattleCapabilities } from './battle-phase.mjs'
import type {
  BattleCell,
  BattlePoint,
  BattleState,
  BattleUnit,
} from './battle-state.mjs'

export interface BattlePointView {
  readonly state: BattleState
  readonly capabilities: BattleCapabilities
  readonly point: BattlePoint
  readonly previous: BattlePoint | null | undefined
  readonly vertical: boolean
  readonly oneClick: boolean
}

export type BattlePointChoice =
  | { readonly kind: 'ignored' }
  | { readonly kind: 'pressed'; readonly point: BattlePoint }
  | { readonly kind: 'refused'; readonly notice: string }
  | {
      readonly kind: 'aimed'
      readonly point: BattlePoint | null
      readonly notice?: string
    }
  | {
      readonly kind: 'ordered'
      readonly order: 'spell'
      readonly point: BattlePoint
      readonly hex: number
      readonly moving: false
    }
  | {
      readonly kind: 'ordered'
      readonly order: 'action'
      readonly point: BattlePoint
      readonly hex: number | undefined
      readonly moving: boolean
    }
  | {
      readonly kind: 'selected'
      readonly point: BattlePoint
      readonly moving: boolean
    }

const board = { left: 58, right: 742, top: 86, bottom: 558 }
const verticalReach = 22
const unitTouch = { side: 25, above: 58, below: 16 }
const notices = {
  spell: 'This spell cannot target that unit or hex.',
  range: 'Target out of range. Move closer before attacking.',
  blocked: 'Cette case est hors de portée ou bloquée.',
}
const ignored: BattlePointChoice = { kind: 'ignored' }

const isOutsideBoard = ({ x: across, y: down }: BattlePoint) =>
  down < board.top ||
  down > board.bottom ||
  across < board.left ||
  across > board.right

function isTouched(unit: BattleUnit, point: BattlePoint, vertical: boolean) {
  if (vertical)
    return Math.hypot(unit.x - point.x, unit.y - point.y) < verticalReach

  return (
    Math.abs(unit.x - point.x) < unitTouch.side &&
    point.y >= unit.y - unitTouch.above &&
    point.y <= unit.y + unitTouch.below
  )
}

function needsSecondTap(
  previous: BattlePoint | null | undefined,
  target: BattlePoint,
  oneClick: boolean,
): boolean {
  const isRepeated = previous?.x === target.x && previous.y === target.y

  return battleAim.isShown() && !oneClick && !isRepeated
}

function chooseSpellPoint(
  { state, previous }: BattlePointView,
  point: BattlePoint,
): BattlePointChoice {
  const cell = spellTargetCell(state, point)
  if (!cell) return { kind: 'aimed', point: null, notice: notices.spell }

  const target = { x: cell.x, y: cell.y }
  if (cell.spellTarget !== true || !Number.isInteger(cell.hex))
    return { kind: 'aimed', point: target }

  if (needsSecondTap(previous, target, spellOneClick())) {
    const notice = readMessage('battleAim.secondTap', getLanguage())

    return { kind: 'aimed', point: target, notice }
  }

  return {
    kind: 'ordered',
    order: 'spell',
    point: target,
    hex: cell.hex,
    moving: false,
  }
}

function refusal(
  unit: BattleUnit | undefined,
  cell: BattleCell | undefined,
): string {
  if (cell?.actionLabel) return ''

  if (!unit) return cell && !cell.reachable ? notices.blocked : ''

  const unreachable =
    unit.enemy && unit.canShootAt === false && unit.canMeleeAt === false

  return unreachable ? notices.range : ''
}

function chooseUnitOrCell(
  view: BattlePointView,
  unit: BattleUnit | undefined,
  selected: BattlePoint,
): BattlePointChoice {
  const { state, previous, oneClick } = view
  const cell = state.battleCells?.find(
    (candidate) => candidate.x === selected.x && candidate.y === selected.y,
  )
  const notice = refusal(unit, cell)
  if (notice) return { kind: 'refused', notice }

  const attacksWall = !!cell?.siegeTarget && cell.actionLabel === 'Attack'
  const moving = !attacksWall && (!unit || unit.stackId === state.activeStack)
  const confirmed =
    !!previous && previous.x === selected.x && previous.y === selected.y
  const isAiming = !moving && needsSecondTap(previous, selected, oneClick)
  const action = contextualBattleAction(state, selected)
  const isWalking = moving && !oneClick && !confirmed
  if (!action.enabled || isAiming || isWalking)
    return { kind: 'selected', point: selected, moving }

  return {
    kind: 'ordered',
    order: 'action',
    point: selected,
    hex: action.hex,
    moving,
  }
}

export function chooseBattlePoint(view: BattlePointView): BattlePointChoice {
  const { state, capabilities, point, vertical, oneClick } = view
  const isAimPossible = capabilities.move && !capabilities.tactics
  const aimed = isAimPossible
    ? battleAim.choose(state, point, oneClick)
    : undefined

  if (aimed) {
    return aimed
  }

  if (isOutsideBoard(point))
    return state.spellTargeting ? ignored : { kind: 'pressed', point }

  if (!capabilities.move) return ignored

  const unit = state.battleUnits?.find((candidate) =>
    isTouched(candidate, point, vertical),
  )
  const place = unit && { x: unit.x, y: unit.y }
  if (state.spellTargeting) return chooseSpellPoint(view, place ?? point)

  if (state.tacticsMode && unit && place)
    return unit.enemy ? ignored : { kind: 'pressed', point: place }

  const selected = place ?? battleHex(point)

  return selected ? chooseUnitOrCell(view, unit, selected) : ignored
}
