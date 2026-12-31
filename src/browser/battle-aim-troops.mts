import { chosenSide } from './battle-duel.mjs'
import { isSamePlace } from './battle-aim-sides.mjs'
import type { AimedTroops, BattleAim } from './battle-aim.types.mjs'
import type { BattleState } from './battle-state.mjs'
import type {
  BattleTroop,
  TroopLook,
} from './relief/contracts/battle.types.mjs'

const GHOST_NAME = 'aimed'
const LEAVING: TroopLook = {
  opacity: 0.3,
  outline: [0, 0, 0],
  strength: 0,
  isTurned: false,
}
const TARGETED: TroopLook = {
  opacity: 1,
  outline: [1.9, 0.16, 0.1],
  strength: 1,
  isTurned: false,
}
const GHOST: TroopLook = {
  opacity: 0.62,
  outline: [0.5, 1.2, 1.7],
  strength: 0.9,
  isTurned: false,
}

export function facesRight(state: BattleState): boolean | undefined {
  const { battleUnits = [] } = state
  const mover = battleUnits.find(({ enemy }) => !enemy)
  const other = battleUnits.find(({ enemy }) => enemy)

  const isKnown = mover !== undefined && other !== undefined

  return isKnown ? mover.x < other.x : undefined
}

export function aimedTroops(
  troops: readonly BattleTroop[],
  duel: BattleAim,
  isFacingRight: boolean,
): AimedTroops {
  const { actor, target } = duel
  const actorName = String(actor.stackId)
  const targetName = String(target.stackId)
  const side = chosenSide(duel)
  const mover = troops.find(({ name }) => name === actorName)
  const isLeaving = side !== undefined && !isSamePlace(side.place, actor)
  const looks = new Map([[targetName, TARGETED]])

  if (isLeaving) {
    looks.set(actorName, LEAVING)
  }

  const shown = troops.map((troop) => {
    const look = looks.get(troop.name)

    return look ? { ...troop, look } : troop
  })

  if (!mover || !isLeaving) {
    const kept = [actorName, targetName]

    return { troops: shown, kept }
  }

  const across = mover.foot.x + side.place.x - actor.x
  const away = mover.foot.y + side.place.y - actor.y
  const isTurned = side.place.x < target.x !== isFacingRight
  const ghost = {
    ...mover,
    name: GHOST_NAME,
    foot: { x: across, y: away },
    look: { ...GHOST, isTurned },
  }
  const everyone = [...shown, ghost]
  const kept = [GHOST_NAME, targetName]

  return { troops: everyone, kept }
}
