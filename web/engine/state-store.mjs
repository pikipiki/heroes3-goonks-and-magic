export function createStateStore(initial) {
  const listeners = new Set()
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
