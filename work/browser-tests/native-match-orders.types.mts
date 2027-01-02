export type BattleOrder = (message: {
  readonly player: number
  readonly number: number
}) => Buffer

export type ArtifactPlace = readonly [number, number, number?]
type TradeVariants = readonly [number, readonly number[]]
interface TradeOrder {
  readonly market: number
  readonly hero?: number
  readonly mode: number
  readonly sold: TradeVariants
  readonly bought?: TradeVariants
  readonly amounts?: readonly number[]
}
interface BattleCommand {
  readonly battle: number
  readonly side: number
  readonly action: number
  readonly unit: number
  readonly spell?: string | undefined
  readonly targets?:
    readonly (readonly [number | undefined, number])[] | undefined
}
export interface MatchOrders {
  ready(): BattleOrder
  move(hero: number, place: readonly [number, number]): BattleOrder
  answer(dialog: number, choice?: number): BattleOrder
  garrison(town: number): BattleOrder
  moveArtifact(source: ArtifactPlace, target: ArtifactPlace): BattleOrder
  arrange(
    what: number,
    source: readonly [number, number],
    target: readonly [number, number],
    amount?: number,
  ): BattleOrder
  upgrade(army: number, slot: number, creature: string): BattleOrder
  hire(hero: string, place: number): BattleOrder
  trade(details: TradeOrder): BattleOrder
  battle(details: BattleCommand): BattleOrder
}
