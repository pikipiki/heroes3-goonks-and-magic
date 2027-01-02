import type { BattleOrder } from './native-match-orders.types.mts'

export interface DuelLayout {
  readonly row: number
  readonly defender: number
  readonly heroes: readonly [string, string]
  readonly pikemen: number
  readonly tactics?: boolean
}
export interface BattleSelection {
  readonly unit?: number
  readonly spell?: string
  readonly targets?: [number | undefined, number][]
}
export interface BattleSeat {
  ask(order: BattleOrder, player?: number): Promise<boolean>
  leave(): void
}
export type BattleMatch = readonly [BattleSeat, BattleSeat]
