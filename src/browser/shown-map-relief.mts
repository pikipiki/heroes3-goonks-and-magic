import { watchState } from './engine/engine-state.mjs'
import { createMapRelief } from './map-relief.mjs'

export const mapRelief = createMapRelief()

if (globalThis.window) {
  watchState(mapRelief.learn)
}
