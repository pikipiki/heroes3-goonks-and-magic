export type Packet = (seat: {
  readonly player: number
  readonly number: number
}) => Buffer
export interface MatchRequests {
  chat(words: string): Packet
  endTurn(): Packet
  visitBuilding(town: number, building: number): Packet
  swapStacks(army: number, other?: number): Packet
  looseFormation(hero: number): Packet
  townName(town: number, name: string): Packet
  wearCostume(hero: number, costume: number): Packet
  saveCostume(hero: number, costume: number): Packet
  moveArtifact(hero: number, source: number, target: number): Packet
  giveBackpack(hero: number, holder: number): Packet
  tradeResource(
    market: number,
    hero: number,
    pair: readonly [number, number],
    amount: number,
  ): Packet
  save(name: string): Packet
  pause(): Packet
  statistics(): Packet
  sortBackpack(hero: number): Packet
  splitStack(army: number): Packet
  incompleteTrade(): Packet
  nestedState(levels: number): Packet
}
export interface MessageHeader {
  readonly type?: number | undefined
  readonly number?: number | undefined
}
export interface MatchAnswer {
  readonly number: number | undefined
  readonly accepted: boolean
  readonly changes: (number | undefined)[]
}
