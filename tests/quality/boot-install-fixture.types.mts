export type InstallPhase =
  | 'install-download'
  | 'install-ready'
  | 'install-storage-quota'
  | 'install-catalogue-error'

export interface FixtureWrite {
  readonly path: string
  readonly offset: number
  readonly length: number
  readonly size: number
}

export interface InstallationReport {
  readonly installed:
    | Awaited<NonNullable<typeof globalThis.goonkAssetsReady>>
    | { readonly error: string }
  readonly index: unknown
  readonly writes: readonly FixtureWrite[]
}
