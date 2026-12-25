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

  function read(): State {
    return current
  }

  function subscribe(listener: () => void): () => void {
    function unsubscribe(): void {
      listeners.delete(listener)
    }

    listeners.add(listener)

    return unsubscribe
  }

  function publish(next: State): void {
    current = next

    for (const listener of listeners) {
      listener()
    }
  }

  return { read, subscribe, publish }
}
