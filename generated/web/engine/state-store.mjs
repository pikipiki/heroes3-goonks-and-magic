export function createStateStore(initial) {
  const listeners = new Set()
  let current = initial
  function read() {
    return current
  }
  function subscribe(listener) {
    function unsubscribe() {
      listeners.delete(listener)
    }
    listeners.add(listener)
    return unsubscribe
  }
  function publish(next) {
    current = next
    for (const listener of listeners) {
      listener()
    }
  }
  return { read, subscribe, publish }
}
