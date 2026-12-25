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

it('stores the choice and announces it when the page can', () => {
  const values = new Map()
  const storage = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
  const announced = vi.fn()

  vi.stubGlobal('dispatchEvent', announced)

  expect(mapTwoClicks(storage)).toBe(false)

  setMapTwoClicks(true, storage)

  expect(mapTwoClicks(storage)).toBe(true)
  expect(announced.mock.calls[0][0].type).toBe('goonk-map-click-preference')

  vi.stubGlobal('dispatchEvent', undefined)
  vi.stubGlobal('localStorage', undefined)

  expect(setMapTwoClicks(true)).toBe(true)
  expect(mapTwoClicks()).toBe(false)
})
