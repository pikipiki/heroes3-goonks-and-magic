import { siegeTargets } from './battle-siege.mjs'
import type { BattleReliefView } from './battle-relief.types.mjs'

const SMALL_SCREEN = 600
const ZOOMS = {
  small: { usual: 0.62, close: 0.42 },
  large: { usual: 1, close: 0.6 },
}

export function restZoom(isClose: boolean): number {
  const { innerWidth: width, innerHeight: height } = globalThis
  const isSmall = Math.min(width, height) < SMALL_SCREEN
  const { usual, close } = isSmall ? ZOOMS.small : ZOOMS.large

  return isClose ? close : usual
}

export function needsWholeField({
  state,
  isActing,
}: Pick<BattleReliefView, 'state' | 'isActing'>): boolean {
  if (isActing) {
    return false
  }

  const isCasting = Boolean(
    state.spellTargeting || state.creatureSpellTargeting,
  )

  return isCasting || siegeTargets(state).length > 0
}
