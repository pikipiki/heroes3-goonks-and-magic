export interface StateSource<State> {
  readonly read: () => State
  readonly subscribe: (listener: () => void) => () => void
}

export interface StateStore<State> extends StateSource<State> {
  readonly publish: (next: State) => void
}

export function createStateStore<State>(initial: State): StateStore<State> {
  const listeners = new Set<() => void>()
  let current = initial
  return {
    read: () => current,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    publish(next) {
      current = next
      for (const listener of listeners) {
        listener()
      }
    },
  }
}
