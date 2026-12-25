export interface StateSource<State> {
  readonly read: () => State
  readonly subscribe: (listener: () => void) => () => void
}

export interface StateStore<State> extends StateSource<State> {
  readonly publish: (next: State) => void
}
