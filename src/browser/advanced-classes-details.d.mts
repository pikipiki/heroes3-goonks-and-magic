export interface ArtifactSetEffect {
  readonly key: string
  readonly amount: number
}

export interface ArtifactSet {
  readonly key: string
  readonly equipped: number
  readonly nextCount?: number
  readonly pieces: readonly {
    readonly name: string
    readonly equipped?: boolean
    readonly owned?: boolean
  }[]
  readonly active?: readonly ArtifactSetEffect[]
  readonly next?: readonly ArtifactSetEffect[]
}

export declare function artifactSetsMarkup(
  sets: readonly ArtifactSet[],
  french: boolean,
): string
