export interface ScenarioMap {
  readonly width?: number | undefined
  readonly height?: number | undefined
  readonly players?: number | undefined
  readonly castleChoices?: number | undefined
  readonly humans?: number | undefined
  readonly humanCounts?: readonly number[] | undefined
}

export type FilterName = 'size' | 'players' | 'humans' | 'computers' | 'faction'

export type FilterValues = Readonly<Record<FilterName, string>>

export interface LobbySeats {
  readonly players?: number
  readonly humanSeats?: number
  readonly castleChoice?: boolean | number
  readonly humanCastleChoices?: number
}
