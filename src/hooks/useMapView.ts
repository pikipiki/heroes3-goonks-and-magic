import { useSyncExternalStore } from 'react'
import {
  MAP_VIEW_EVENT,
  mapViewPreferences,
} from '../browser/map-view-preferences.mjs'
import type { MapViewPreferences } from '../browser/map-view-preferences.types.mjs'

function subscribeToView(listener: () => void): () => void {
  function unsubscribe(): void {
    window.removeEventListener(MAP_VIEW_EVENT, listener)
  }

  window.addEventListener(MAP_VIEW_EVENT, listener)

  return unsubscribe
}

function readMist(): MapViewPreferences['mist'] {
  return mapViewPreferences().mist
}

function readTilt(): MapViewPreferences['tilt'] {
  return mapViewPreferences().tilt
}

function readWaves(): MapViewPreferences['waves'] {
  return mapViewPreferences().waves
}

export function useMapView(): MapViewPreferences {
  const mist = useSyncExternalStore(subscribeToView, readMist)
  const tilt = useSyncExternalStore(subscribeToView, readTilt)
  const waves = useSyncExternalStore(subscribeToView, readWaves)

  return { mist, tilt, waves }
}
