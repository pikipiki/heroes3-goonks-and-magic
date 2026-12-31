import { battleAim } from './battle-aim.mjs'
import type { FirstTap, SecondTap } from './battle-second-tap.types.mjs'
import type { BattlePoint } from './battle-state.mjs'

const SAME_FINGER = 24
const PATIENCE = 1200

function isRepeated(
  { point, moment }: FirstTap,
  next: BattlePoint,
  clock: number,
): boolean {
  const distance = Math.hypot(point.x - next.x, point.y - next.y)

  return distance < SAME_FINGER && clock - moment < PATIENCE
}

export function createSecondTap(): SecondTap {
  let first: FirstTap | undefined

  return (point) => {
    const moment = performance.now()
    const target = battleAim.source.read()?.target
    const isSecond = first !== undefined && isRepeated(first, point, moment)

    first = { point, moment }

    return isSecond ? target : undefined
  }
}
