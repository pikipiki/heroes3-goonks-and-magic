import { NATIVE_BATTLE_REGION } from './battle-scene.mjs'
import type { MapOverview } from './map-overview.mjs'
import {
  BATTLE_REGION,
  TOWN_REGION,
  type LayoutRegion,
} from './mobile-layout.mjs'

const defaultMapRegion: LayoutRegion = { x: 6, y: 6, w: 598, h: 550 }

export interface SceneRegionState {
  readonly mode: string
  readonly mapOverview?: Pick<MapOverview, 'view'> | null
  readonly rect?: LayoutRegion | null
}

export function sceneRegion(state: SceneRegionState): LayoutRegion {
  if (state.mode === 'map') return state.mapOverview?.view ?? defaultMapRegion

  if (state.mode === 'town') return TOWN_REGION

  if (state.mode === 'battle') return NATIVE_BATTLE_REGION

  return state.rect && state.rect.w > 0 ? state.rect : BATTLE_REGION
}
