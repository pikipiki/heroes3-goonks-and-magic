import type { ReliefQuality } from './relief/contracts/relief.types.mjs'
import type {
  CastleTown,
  CastleTownOptions,
  NamedBuilding,
  TownPlacedTarget,
  TownReading,
} from './relief/contracts/town.types.mjs'

export interface TownReliefModule {
  readonly openCastleTown: (
    options: CastleTownOptions,
  ) => CastleTown | undefined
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

export interface TownReliefHostOptions {
  readonly root: HTMLElement
  readonly load: () => Promise<TownReliefModule>
  readonly onFailure: () => void
}

export interface TownReliefHost {
  readonly open: (
    quality: ReliefQuality,
    read: () => TownReading,
  ) => Promise<void>
  readonly close: () => void
  readonly resize: (width: number, height: number) => void
  readonly isOpen: () => boolean
  readonly shownTown: () => CastleTown | undefined
}

export type PlacedBuildings<Building> = readonly (Building & TownPlacedTarget)[]

export interface TownRelief<Building extends NamedBuilding> {
  readonly follow: (
    view: TownReliefView<Building>,
  ) => PlacedBuildings<Building> | undefined
  readonly release: () => void
}
