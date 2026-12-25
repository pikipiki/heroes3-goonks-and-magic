import type { BattlePoint, BattleState } from './battle-state.mjs'

export interface ContextualBattleAction {
  readonly label: string
  readonly enabled: boolean
  readonly hex: number | undefined
}

export function contextualBattleAction(
  state: BattleState,
  point: BattlePoint | null | undefined,
): ContextualBattleAction {
  const cell =
    point &&
    (state.battleCells || []).find(
      (candidate) =>
        Math.hypot(candidate.x - point.x, candidate.y - point.y) < 16,
    )
  if (state.spellTargeting)
    return {
      label: state.selectedSpell ? 'Cast ' + state.selectedSpell : 'Cast spell',
      enabled: cell?.spellTarget === true,
      hex: cell?.hex,
    }

  const ally =
    point &&
    (state.battleUnits || []).find(
      (unit) =>
        !unit.enemy && Math.hypot(unit.x - point.x, unit.y - point.y) < 16,
    )
  const fallback =
    ally && state.creatureCanCast && state.creatureSpellName
      ? 'Cast ' + state.creatureSpellName
      : 'Move'

  return {
    label: cell?.actionLabel || fallback,
    enabled: !!cell?.actionLabel,
    hex: cell?.hex,
  }
}
