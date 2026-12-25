import type { NativeArea } from '../browser/native-area.types.mjs'

export type EntranceName = 'invite' | 'thievesGuild'

export interface TavernEntrance {
  readonly name: EntranceName
  readonly area: NativeArea
}

export interface TavernGuest {
  readonly place: number
  readonly heroId: number
  readonly name: string
  readonly description: string
}

export interface TavernView {
  readonly price: string
  readonly guests: readonly TavernGuest[]
  readonly canRecruit: boolean
  readonly entrances: readonly TavernEntrance[]
  readonly refusal: string
  readonly rumor: string
}
