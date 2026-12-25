import type { StateStore } from './state-store.types.mjs'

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
