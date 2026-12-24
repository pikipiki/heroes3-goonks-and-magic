import { NATIVE_BATTLE_REGION } from './battle-scene.mjs'
import { BATTLE_REGION, TOWN_REGION } from './mobile-layout.mjs'
const defaultMapRegion = { x: 6, y: 6, w: 598, h: 550 }
export function sceneRegion(state) {
  if (state.mode === 'map') return state.mapOverview?.view ?? defaultMapRegion
  if (state.mode === 'town') return TOWN_REGION
  if (state.mode === 'battle') return NATIVE_BATTLE_REGION
  return state.rect && state.rect.w > 0 ? state.rect : BATTLE_REGION
}
