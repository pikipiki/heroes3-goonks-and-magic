import type { BattleObstacles } from './engine-battle-obstacles.types.mjs'

const WORD_BITS = 32

export function battleObstacles(): BattleObstacles | undefined {
  return globalThis.window?.goonkBattleObstacles
}

export function shareBattleObstacles(isWanted: boolean): void {
  window.goonkBattleObstacles = undefined
  window.Module?._vcmiShareObstacles?.(Number(isWanted))
}

function raisedWord(raised: readonly number[], place: number): number {
  const first = place * WORD_BITS
  let word = 0

  for (const rank of raised) {
    if (rank >= first && rank < first + WORD_BITS) {
      word |= 1 << (rank - first)
    }
  }

  return word >>> 0
}

export function raiseBattleObstacles(raised: readonly number[]): void {
  const first = raisedWord(raised, 0)
  const second = raisedWord(raised, 1)

  window.Module?._vcmiRaiseObstacles?.(first, second)
}
