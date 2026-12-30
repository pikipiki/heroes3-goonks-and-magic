export interface CityRankingsState {
  readonly mode: string
  readonly dialogKind: string
  readonly thievesGuild: {
    readonly players: readonly {
      readonly color: number
      readonly hero: string
      readonly creature: string | undefined
      readonly personality: string
      readonly primarySkills: readonly number[]
    }[]
    readonly rows: readonly {
      readonly label: string
      readonly ranks: Readonly<Record<string, number>>
    }[]
  }
}
