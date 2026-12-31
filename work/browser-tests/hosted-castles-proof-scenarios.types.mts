export interface CastleBridge {
  readonly queries: readonly (readonly (string | null)[])[]
  readonly requests: readonly unknown[]
  readonly requestsIds: readonly string[]
  acknowledge(): void
}
export interface CastleSnapshots<Snapshot> {
  redSelected: Snapshot
  bluePicker: Snapshot
  blueSelected: Snapshot
}
