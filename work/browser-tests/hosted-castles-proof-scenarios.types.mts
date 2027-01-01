export interface CastleBridge {
  readonly queries: readonly (readonly (string | null)[])[]
  readonly requests: readonly unknown[]
  readonly requestsIds: readonly string[]
  acknowledge(): void
}
export type CastleSnapshots<Snapshot> = {
  redSelected: Snapshot
  bluePicker: Snapshot
  blueSelected: Snapshot
}
