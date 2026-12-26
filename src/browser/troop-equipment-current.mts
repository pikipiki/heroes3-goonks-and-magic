import {
  disposeMaterialRoot,
  showTroopEquipmentCurrent,
  updateScreen,
} from './ui/mui-runtime.mjs'

import type {
  TroopEquipmentCurrentStore,
  TroopEquipmentCurrentView,
} from '../components/hero/TroopEquipmentCurrent/TroopEquipmentCurrent.types.js'
import type { TroopEquipmentPresentation } from './troop-equipment-current.types.mjs'

const presentations = new WeakMap<Element, TroopEquipmentPresentation>()

function createPresentation(
  initial: TroopEquipmentCurrentView,
): TroopEquipmentPresentation {
  const subscribers = new Set<() => void>()
  let snapshot = initial
  let signature = JSON.stringify(initial)

  function getSnapshot(): TroopEquipmentCurrentView {
    return snapshot
  }

  function subscribe(notify: () => void): () => void {
    subscribers.add(notify)

    return () => subscribers.delete(notify)
  }

  function replace(next: TroopEquipmentCurrentView): void {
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

  const store: TroopEquipmentCurrentStore = { getSnapshot, subscribe }

  return { store, replace }
}

export function paintEquippedTroop(
  host: Element,
  view: TroopEquipmentCurrentView,
): void {
  const current = presentations.get(host)
  if (current) {
    current.replace(view)

    return
  }

  const incoming = createPresentation(view)
  presentations.set(host, incoming)
  showTroopEquipmentCurrent(host, { store: incoming.store })
}

export function releaseEquippedTroop(host: Element): void {
  if (presentations.delete(host)) {
    disposeMaterialRoot(host, false)
  }
}
