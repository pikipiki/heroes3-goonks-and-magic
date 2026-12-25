import type { LobbyState } from './engine/lobby-schema.mjs'

export type PlayerSetting = 'faction' | 'incomePercent'

export interface PendingChoice {
  readonly color: number
  readonly setting: PlayerSetting
  readonly previous: number
  readonly value: number
}

export interface PlayerChoices {
  readonly show: (lobby: LobbyState) => LobbyState
  readonly settle: (lobby: LobbyState) => void
  readonly chooseTown: (color: number, town: number) => void
  readonly chooseIncome: (color: number, income: number) => void
}
