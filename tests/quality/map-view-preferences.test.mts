import { afterEach, expect, it, vi } from 'vitest'

import {
  MAP_VIEW_EVENT,
  mapViewPreferences,
  saveMapView,
  USUAL_MAP_VIEW,
} from '../../generated/web/map-view-preferences.mjs'

import type { MapViewPreferences } from '../../src/browser/map-view-preferences.types.mts'

function refuse(): never {
  throw new Error('storage refused')
}

function memory(values = new Map<string, string>()) {
  function getItem(entryKey: string): string | null {
    return values.get(entryKey) ?? null
  }

  function setItem(entryKey: string, value: string): void {
    values.set(entryKey, value)
  }

  return { getItem, setItem }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

it('starts with clouds, a low view, gentle waves and light weather', () => {
  expect(mapViewPreferences(memory())).toEqual({
    mist: 'clouds',
    tilt: 'low',
    waves: 'gentle',
    weather: 'light',
  })
})

const CHOICES: readonly MapViewPreferences[] = [
  { mist: 'black', tilt: 'middle', waves: 'calm', weather: 'off' },
  { mist: 'starfield', tilt: 'high', waves: 'strong', weather: 'strong' },
]

it.each(CHOICES)(
  'remembers $mist, $tilt, $waves and $weather, and tells the game',
  (choice) => {
    const announce = vi.fn<(event: Event) => boolean>()

    vi.stubGlobal('localStorage', memory())
    vi.stubGlobal('dispatchEvent', announce)
    saveMapView(choice)

    expect(mapViewPreferences()).toEqual(choice)
    expect(announce.mock.lastCall?.[0].type).toBe(MAP_VIEW_EVENT)
  },
)

it('keeps the usual view when the browser refuses its storage', () => {
  const announce = vi.fn()
  const refused = { getItem: refuse, setItem: refuse }

  vi.stubGlobal('dispatchEvent', announce)
  saveMapView({ ...USUAL_MAP_VIEW, mist: 'black' }, refused)

  expect(mapViewPreferences(refused)).toEqual(USUAL_MAP_VIEW)
  expect(announce).not.toHaveBeenCalled()
})
