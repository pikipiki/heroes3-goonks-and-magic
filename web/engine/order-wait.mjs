export function createOrderWait({
  isObserved,
  isAbandoned = () => false,
  lifetime = Infinity,
  clock = () => Date.now(),
}) {
  let pending = null
  function outcomeOf(state, order) {
    if (isAbandoned(state, order)) return 'abandoned'
    if (clock() - order.started > lifetime) return 'expired'
    return isObserved(state, order) ? 'observed' : null
  }
  return {
    get pending() {
      return pending
    },
    begin(details) {
      pending = { ...details, started: clock() }
    },
    forget() {
      pending = null
    },
    settle(state) {
      if (!pending) return null
      const order = pending
      const outcome = outcomeOf(state, order)
      if (!outcome) return null
      pending = null
      return { outcome, order }
    },
  }
}
