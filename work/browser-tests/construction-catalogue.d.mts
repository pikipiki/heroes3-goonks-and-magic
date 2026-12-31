export const factions: string[]

export interface ConstructionRoute {
  readonly key: string
  readonly name: string
  readonly steps: string[]
  readonly manual: string[]
}

export interface ConstructionCatalogue {
  readonly faction: string
  readonly buildings: { readonly key: string; readonly id: number }[]
  readonly routes: ConstructionRoute[]
}

export function constructionCatalogue(
  faction: string,
  language?: string,
): ConstructionCatalogue
