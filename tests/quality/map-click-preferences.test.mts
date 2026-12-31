import { afterEach, expect, it, vi } from 'vitest'
import {
  mapTwoClicks,
  setMapTwoClicks,
} from '../../web/map-click-preferences.mjs'

afterEach(() => vi.unstubAllGlobals())

const blocked = {
  getItem: () => {
    throw new Error('blocked')
  },
  setItem: () => {
    throw new Error('quota')
  },
}

it('remembers the last choice when the storage is blocked', () => {
  expect(setMapTwoClicks(true, blocked)).toBe(true)
  expect(mapTwoClicks(blocked)).toBe(true)
  expect(setMapTwoClicks(0, blocked)).toBe(false)
  expect(mapTwoClicks(blocked)).toBe(false)
})

function storageOf(values: Map<string, string>): object {
  function getItem(name: string): string | null {
    return values.get(name) ?? null
  }

  function setItem(name: string, value: string): void {
    values.set(name, value)
  }

  return { getItem, setItem }
}

it('asks for two clicks on the 3D map until the player chooses', () => {
  const values = new Map<string, string>([['heroes-goonk.relief', 'high']])

  vi.stubGlobal('localStorage', storageOf(values))

  expect(mapTwoClicks()).toBe(true)

  setMapTwoClicks(false)

  expect(mapTwoClicks()).toBe(false)
})

it('stores the choice and announces it when the page can', () => {
  const values = new Map<string, string>()
  const storage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  }
  const announced = vi.fn<(event: Event) => boolean>()

  vi.stubGlobal('dispatchEvent', announced)

  expect(mapTwoClicks(storage)).toBe(false)

  setMapTwoClicks(true, storage)

  expect(mapTwoClicks(storage)).toBe(true)

  if (announced.mock.calls[0] === undefined) {
    throw new Error('Expected the map click preference event')
  }

  expect(announced.mock.calls[0][0].type).toBe('goonk-map-click-preference')

  vi.stubGlobal('dispatchEvent', undefined)
  vi.stubGlobal('localStorage', undefined)

  expect(setMapTwoClicks(true)).toBe(true)
  expect(mapTwoClicks()).toBe(false)
})
