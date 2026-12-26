import {
  disposeMaterialRoot,
  showTroopEquipmentCurrent,
  updateScreen,
} from './ui/mui-runtime.mjs'
const presentations = new WeakMap()
function createPresentation(initial) {
  const subscribers = new Set()
  let snapshot = initial
  let signature = JSON.stringify(initial)
  function getSnapshot() {
    return snapshot
  }
  function subscribe(notify) {
    subscribers.add(notify)
    return () => subscribers.delete(notify)
  }
  function replace(next) {
    const nextSignature = JSON.stringify(next)
    if (signature === nextSignature) {
      return
    }
    signature = nextSignature
    updateScreen(() => {
      snapshot = next
      for (const notify of subscribers) {
        notify()
      }
    })
  }
  const store = { getSnapshot, subscribe }
  return { store, replace }
}
export function paintEquippedTroop(host, view) {
  const current = presentations.get(host)
  if (current) {
    current.replace(view)
    return
  }
  const incoming = createPresentation(view)
  presentations.set(host, incoming)
  showTroopEquipmentCurrent(host, { store: incoming.store })
}
export function releaseEquippedTroop(host) {
  if (presentations.delete(host)) {
    disposeMaterialRoot(host, false)
  }
}
