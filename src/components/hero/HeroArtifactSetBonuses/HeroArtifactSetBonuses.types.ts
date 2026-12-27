export interface HeroArtifactSetBonusesProps {
  readonly currentTitle: string
  readonly emptyLabel: string
  readonly current: readonly {
    readonly key: string
    readonly label: string
  }[]
  readonly next?: {
    readonly title: string
    readonly effects: readonly {
      readonly key: string
      readonly label: string
    }[]
  }
}
