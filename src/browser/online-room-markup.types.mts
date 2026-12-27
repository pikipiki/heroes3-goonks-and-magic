import type { OnlineMatchFooterProps } from '../components/online/OnlineMatchFooter/OnlineMatchFooter.types.js'
import type { OnlineMatchRosterProps } from '../components/online/OnlineMatchRoster/OnlineMatchRoster.types.js'
import type { OnlineRoomActionView } from '../components/online/OnlineRoomEntry/OnlineRoomEntry.types.js'

export interface MatchFaction {
  readonly identifier: number
  readonly label: string
}

export interface MatchFactionChoice {
  readonly label: string
  readonly factions: readonly MatchFaction[]
  readonly selected: number | undefined
}

export interface MatchCheatsChoice {
  readonly label: string
  readonly checked: boolean
  readonly disabled: boolean
}

export interface MatchConfiguration {
  readonly heading: string
  readonly scenario: string
  readonly selectedMap: boolean
  readonly factionChoice: MatchFactionChoice | undefined
  readonly controls: readonly OnlineRoomActionView[]
  readonly cheats: MatchCheatsChoice
  readonly save: OnlineRoomActionView | undefined
}

export interface MatchPresentation {
  readonly roster: OnlineMatchRosterProps
  readonly configuration: MatchConfiguration
  readonly footer: OnlineMatchFooterProps
}

export type MatchBody = Omit<MatchPresentation, 'footer'>
