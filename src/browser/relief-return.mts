import type { ReliefLeave } from './relief/contracts/graphics.types.mjs'
import type { ReliefReturn } from './relief-return.types.mjs'

const LONGEST_LOSS = 1200
const FIRST_REST = 1000
const MOST_RETURNS = 6
const CALM_TIME = 60_000

export function createReliefReturn(): ReliefReturn {
  let wasShown = false
  let lostSince: number | undefined
  let restsUntil = 0
  let returns = 0

  function note(isShown: boolean): void {
    wasShown ||= isShown
    lostSince = isShown ? undefined : performance.now()
  }

  function isOverdue(): boolean {
    return (
      lostSince !== undefined && performance.now() - lostSince > LONGEST_LOSS
    )
  }

  function isResting(): boolean {
    return performance.now() < restsUntil
  }

  function tryLater(reason: ReliefLeave): boolean {
    const isPassing = reason === 'lost' || (reason === 'webgl' && wasShown)
    const moment = performance.now()

    lostSince = undefined

    if (moment - restsUntil > CALM_TIME) {
      returns = 0
    }

    if (!isPassing || returns >= MOST_RETURNS) {
      return false
    }

    restsUntil = moment + FIRST_REST * 2 ** returns
    returns += 1

    return true
  }

  return { note, isOverdue, isResting, tryLater }
}
