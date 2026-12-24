export interface HostedFaction {
  readonly id: number
  readonly key?: string
  readonly name?: string
}

export interface HostedSeat {
  readonly color?: number
  readonly human?: boolean
  readonly computer?: boolean
}

export interface CastleScenario {
  readonly castles?: readonly (readonly HostedFaction[] | null)[]
  readonly seats?: readonly HostedSeat[]
  readonly fixedCastles?: readonly (HostedFaction | null)[]
}

export interface HostedCastles {
  readonly humanSeats: readonly number[]
  readonly factions: readonly (number | null)[]
  readonly update: (scenario: CastleScenario | undefined) => void
  readonly setPending: (pending: boolean) => void
  readonly setHumanCount: (count: number) => void
  readonly activate: (button: HTMLElement) => boolean
}

export declare function mountHostedCastles(
  root: Element,
  french: boolean,
  onRosterChange: () => void,
): HostedCastles
