import type { BuilderData } from '../../src/browser/engine/cave-builder-schema.mjs'

export interface DemolitionTown {
  readonly mode: string
  readonly day: number
  readonly townName: string
  readonly townFaction: string
  readonly resources: readonly number[]
  readonly resourceTypes: readonly {
    readonly key: string
    readonly name: string
  }[]
  readonly caveBuilder: BuilderData & { readonly town: number }
}

export interface DemolitionTownState extends DemolitionTown {
  readonly turn: boolean
  readonly sessionState: number
  readonly armyTownId: number
  readonly buildings: readonly never[]
}
