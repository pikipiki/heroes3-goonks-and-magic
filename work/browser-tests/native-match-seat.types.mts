import type { Socket } from 'node:net'
import type { Packet, MatchAnswer } from './native-match-messages.types.mts'

export interface MatchSeat {
  left(): Promise<readonly unknown[]>
  leave(): Socket
  send(content: Buffer): boolean
  ask(content: Packet, player?: number): Promise<boolean>
  follow(content: Packet, player?: number): Promise<MatchAnswer>
}
interface MapSeat {
  readonly human: boolean
  readonly color: number
}
interface MatchScenario {
  readonly id: string
  readonly seats: readonly MapSeat[]
}
export interface SeatEngine {
  readonly checkpoint: string
  join(seat: number): Socket
  scenarios(players: number): Promise<readonly MatchScenario[]>
}
export interface MatchPair {
  readonly scenario: string
  readonly seats: number[]
  readonly factions: null[]
}
