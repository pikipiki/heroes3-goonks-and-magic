import { battleCapabilities } from './battle-phase.mjs'
import {
  paintOrderArrow,
  paintReticle,
  paintSelectionHex,
} from './battle-selection-marks.mjs'
import type { BattleCapabilities } from './battle-phase.mjs'
import type {
  BattleCell,
  BattlePoint,
  BattleState,
  BattleUnit,
} from './battle-state.mjs'
import type { BattleMarkContext } from './battle-mark-context.types.mts'
import type { FittedLayout } from './mobile-layout.mjs'

export {
  paintMeleeTargets,
  paintShotTargets,
  paintSpellTargets,
} from './battle-target-marks.mjs'

export interface BattleGuidance {
  readonly actor: BattleUnit | null | undefined
  readonly ready: boolean
  readonly cells: readonly BattleCell[]
  readonly shotTargets: readonly BattleUnit[]
  readonly meleeTargets: readonly BattleUnit[]
  readonly spellTargets: readonly BattleUnit[]
  readonly invalidSpellTargets: readonly BattleUnit[]
  readonly beneficialTargets: readonly BattleUnit[]
  readonly label: string
}

const NATIVE_SUPPORT_ACTION = /^(?:Heal$|Cast \S)/u
const healerKeys = ['archangel', 'mastergenie', 'firstaidtent', 'ogremage']

const position = (place: BattlePoint): string => place.x + ',' + place.y

function canSupport(state: BattleState): boolean {
  const unit = state.activeUnit

  return (
    state.creatureCanCast === true ||
    unit?.canHealOrBuff === true ||
    healerKeys.some((key) => (unit?.key || '').toLowerCase().includes(key)) ||
    (unit?.abilities || []).some((ability) =>
      /soin|soign|guér|heal|resurrect|résurrect|bénéfique|beneficial/i.test(
        ability,
      ),
    )
  )
}

function supportedAllies(
  state: BattleState,
  units: readonly BattleUnit[],
  grid: readonly BattleCell[],
  actor: BattleUnit | null | undefined,
): BattleUnit[] {
  const nativeActions = grid.some((cell) => Object.hasOwn(cell, 'actionLabel'))

  if (!nativeActions && !canSupport(state)) {
    return []
  }

  return units.filter(
    (unit) =>
      !unit.enemy &&
      (nativeActions
        ? grid.some(
            (cell) =>
              cell.x === unit.x &&
              cell.y === unit.y &&
              NATIVE_SUPPORT_ACTION.test(cell.actionLabel ?? ''),
          )
        : unit.stackId !== actor?.stackId),
  )
}

function spellMarks(
  units: readonly BattleUnit[],
  grid: readonly BattleCell[],
  targeting: boolean,
): Pick<BattleGuidance, 'spellTargets' | 'invalidSpellTargets'> {
  const marked = (legal: boolean): Set<string> =>
    new Set(
      targeting
        ? grid.filter((cell) => cell.spellTarget === legal).map(position)
        : [],
    )

  const allowed = marked(true)
  const refused = marked(false)

  return {
    spellTargets: units.filter((unit) => allowed.has(position(unit))),
    invalidSpellTargets: units.filter((unit) => refused.has(position(unit))),
  }
}

function isReady(
  state: BattleState,
  actor: BattleUnit | null | undefined,
  capabilities: BattleCapabilities,
): boolean {
  const controlled = state.activeUnit?.controlled ?? !actor?.enemy

  return (
    !!actor &&
    controlled &&
    !state.spellTargeting &&
    capabilities.move &&
    (!capabilities.tactics || capabilities.endTactics)
  )
}

export function battleGuidance(state: BattleState): BattleGuidance {
  const units = state.battleUnits || []
  const grid = state.battleCells || []
  const actor =
    state.activeStack === undefined
      ? null
      : units.find((unit) => unit.stackId === state.activeStack)
  const capabilities = battleCapabilities(state)
  const ready = isReady(state, actor, capabilities)
  const attacking = ready && capabilities.combatReady
  const occupied = new Set(units.flatMap((unit) => unit.occupied || []))

  return {
    actor,
    ready,
    cells: ready
      ? grid.filter((cell) => cell.reachable && !occupied.has(cell.hex))
      : [],
    shotTargets: attacking
      ? units.filter((unit) => unit.enemy && unit.canShootAt === true)
      : [],
    meleeTargets: attacking
      ? units.filter(
          (unit) => unit.enemy && unit.canMeleeAt === true && !unit.canShootAt,
        )
      : [],
    ...spellMarks(units, grid, capabilities.targeting),
    beneficialTargets: attacking
      ? supportedAllies(state, units, grid, actor)
      : [],
    label: capabilities.tactics ? 'À placer' : 'À jouer',
  }
}

export function paintActiveCreature(
  ctx: BattleMarkContext,
  guidance: Pick<BattleGuidance, 'actor' | 'ready'>,
  layout: FittedLayout,
): void {
  const { actor, ready } = guidance
  if (!ready || !actor) return

  const { scale } = layout
  const sceneX = layout.dx + (actor.x - layout.x) * scale
  const sceneY = layout.dy + (actor.y - layout.y) * scale
  if (
    sceneX + 44 * scale < layout.dx ||
    sceneX - 44 * scale > layout.dx + layout.w * scale ||
    sceneY + 16 * scale < layout.dy ||
    sceneY - 88 * scale > layout.dy + layout.h * scale
  )
    return

  ctx.save()
  ctx.beginPath()
  ctx.ellipse(
    sceneX,
    sceneY + 14 * scale,
    24 * scale,
    7.5 * scale,
    0,
    0,
    Math.PI * 2,
  )
  ctx.fillStyle = 'rgba(0,240,255,0.32)'
  ctx.fill()
  ctx.strokeStyle = '#000000'
  ctx.lineWidth = 6
  ctx.stroke()
  ctx.strokeStyle = '#00f0ff'
  ctx.lineWidth = 3.5
  ctx.stroke()
  ctx.strokeStyle = '#ffffff'
  ctx.lineWidth = 1.5
  ctx.stroke()
  ctx.restore()
}

function targetColors(isEnemy: boolean, isFriendly: boolean) {
  if (isEnemy)
    return { fillColor: 'rgba(235,40,40,0.55)', strokeColor: '#ff4d4d' }

  return isFriendly
    ? { fillColor: 'rgba(30,195,200,0.5)', strokeColor: '#50e6ff' }
    : { fillColor: 'rgba(255,230,0,0.6)', strokeColor: '#ffffff' }
}

export function paintSelectedTile(
  ctx: BattleMarkContext,
  selected: BattlePoint | null | undefined,
  layout: Pick<FittedLayout, 'dx' | 'dy' | 'x' | 'y' | 'scale'>,
  state: BattleState,
  isMove: unknown = true,
): void {
  if (!selected || state.mode !== 'battle') return

  const { actor, meleeTargets, beneficialTargets } = battleGuidance(state)

  const isSelected = (unit: BattlePoint): boolean =>
    Math.hypot(unit.x - selected.x, unit.y - selected.y) < 16

  const target = (state.battleUnits || []).find(isSelected)
  const isEnemy = target?.enemy === true
  const isFriendly =
    (target && !target.enemy) || beneficialTargets.some(isSelected)
  const isMelee = meleeTargets.some(isSelected)
  const point = {
    x: layout.dx + (selected.x - layout.x) * layout.scale,
    y: layout.dy + (selected.y - layout.y) * layout.scale,
  }
  const { fillColor, strokeColor } = targetColors(isEnemy, isFriendly)
  ctx.save()
  if (actor && ((isMove && !target) || (isMelee && target)))
    paintOrderArrow(
      ctx,
      {
        x: layout.dx + (actor.x - layout.x) * layout.scale,
        y: layout.dy + (actor.y - layout.y) * layout.scale,
      },
      point,
      layout.scale,
      isMelee ? '#ff4d4d' : '#ffe640',
    )

  paintSelectionHex(ctx, point, layout.scale, fillColor, strokeColor)
  paintReticle(ctx, point, layout.scale, strokeColor)
  ctx.restore()
}
