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

export type PlacedBuildings<Building> = readonly (Building & TownPlacedTarget)[]

export interface TownReliefLife {
  readonly warm: () => void
  readonly close: () => void
}

export interface TownRelief<
  Building extends NamedBuilding,
> extends TownReliefLife {
  readonly prepare: (view: TownReliefView<Building>) => TownOpening
  readonly follow: (
    view: TownReliefView<Building>,
  ) => PlacedBuildings<Building> | undefined
  readonly release: () => void
}
