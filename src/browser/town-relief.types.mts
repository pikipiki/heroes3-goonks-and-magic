import type {
  ReliefTown,
  ReliefTownOptions,
  NamedBuilding,
  TownPlacedTarget,
} from './relief/contracts/town.types.mjs'

export interface TownReliefModule {
  readonly openReliefTown: (
    options: ReliefTownOptions,
  ) => ReliefTown | undefined
}

export interface TownReliefOptions {
  readonly root: HTMLElement
  readonly measure: (label: string) => number
  readonly load?: () => Promise<TownReliefModule>
}

export interface TownReliefView<Building extends NamedBuilding> {
  readonly faction: string
  readonly width: number
  readonly height: number
  readonly buildings: readonly Building[]
  readonly day: unknown
  readonly hovered: number | undefined
}

export type TownReliefRequest = Pick<
  ReliefTownOptions,
  'faction' | 'quality' | 'read'
>

export type TownOpening = 'flat' | 'loading' | 'ready'

export interface OpenedWindow {
  readonly mode: string
}

export interface TownReliefHostOptions {
  readonly root: HTMLElement
  readonly load: () => Promise<TownReliefModule>
  readonly onFailure: () => void
}

export interface TownReliefHost {
  readonly prepare: (request: TownReliefRequest) => boolean
  readonly show: (width: number, height: number) => void
  readonly rest: () => void
  readonly close: () => void
  readonly shownTown: () => ReliefTown | undefined
}

export type PlacedBuildings<Building> = readonly (Building & TownPlacedTarget)[]

export interface TownRelief<Building extends NamedBuilding> {
  readonly warm: () => void
  readonly prepare: (view: TownReliefView<Building>) => TownOpening
  readonly follow: (
    view: TownReliefView<Building>,
  ) => PlacedBuildings<Building> | undefined
  readonly release: () => void
}
