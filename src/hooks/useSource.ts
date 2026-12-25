import { useSyncExternalStore } from 'react'
import type { StateSource } from '../browser/engine/state-store.mjs'

export function useSource<State>({
  subscribe,
  read,
}: StateSource<State>): State {
  return useSyncExternalStore(subscribe, read)
}
