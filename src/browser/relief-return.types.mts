import type { ReliefLeave } from './relief/contracts/graphics.types.mjs'

export interface ReliefReturn {
  readonly note: (isShown: boolean) => void
  readonly isOverdue: () => boolean
  readonly isResting: () => boolean
  readonly tryLater: (reason: ReliefLeave) => boolean
}
