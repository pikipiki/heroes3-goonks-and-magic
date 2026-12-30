import { it, expect, vi, afterEach } from 'vitest'
import {
  MAP_SETTINGS_KEY,
  MAP_SPEEDS,
  parseMapSettings,
  createMapSettings,
} from '../../web/map-settings.mjs'

import type { MapSettings } from '../../src/browser/map-settings.mts'

declare const JSON: {
  parse(text: string | undefined): unknown
  stringify(value: unknown): string
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

it('parses valid JSON or object settings and rejects invalid values', () => {
  expect(MAP_SPEEDS).toEqual([200, 150, 100, 50, 25, 0])
  expect(
    parseMapSettings(JSON.stringify({ moveTime: 50, hideEnemyMoves: true })),
  ).toEqual({ moveTime: 50, hideEnemyMoves: true })
  expect(parseMapSettings({ moveTime: 0, hideEnemyMoves: false })).toEqual({
    moveTime: 0,
    hideEnemyMoves: false,
  })
  expect(parseMapSettings('{not json')).toBeNull()
  expect(parseMapSettings({ moveTime: 77, hideEnemyMoves: false })).toBeNull()
  expect(parseMapSettings({ moveTime: 100, hideEnemyMoves: 'yes' })).toBeNull()
  expect(parseMapSettings(null)).toBeNull()
})

it('syncs saved preferences, observes native updates and persists changes', () => {
  const storeMap = new Map([
    [MAP_SETTINGS_KEY, JSON.stringify({ moveTime: 25, hideEnemyMoves: true })],
  ])
  const storage = {
    getItem: (key: string): string | null => storeMap.get(key) ?? null,
    setItem: (key: string, value: string): Map<string, string> =>
      storeMap.set(key, value),
  }
  const sent: MapSettings[] = []
  const settings = createMapSettings({
    send: (payload) => sent.push(payload),
    storage,
  })

  expect(settings.current).toEqual({
    moveTime: 25,
    hideEnemyMoves: true,
    ready: false,
    pending: false,
  })
  expect(settings.change({ moveTime: 100 })).toBe(false)

  settings.observe({ moveTime: Number.NaN, enemyMoveTime: 100 })

  expect(settings.current.ready).toBe(false)

  settings.observe({ moveTime: 150, enemyMoveTime: 150 })

  expect(sent).toEqual([{ moveTime: 25, hideEnemyMoves: true }])
  expect(settings.current.pending).toBe(true)

  settings.observe({ moveTime: 25, enemyMoveTime: 25 })

  expect(settings.current.pending).toBe(true)

  settings.observe({ moveTime: 25, enemyMoveTime: -1 })

  expect(settings.current.pending).toBe(false)

  settings.observe({ moveTime: 999, enemyMoveTime: 100 })

  expect(settings.current).toEqual({
    moveTime: 150,
    hideEnemyMoves: false,
    ready: true,
    pending: false,
  })

  expect(settings.change({ moveTime: 777 })).toBe(false)
  expect(settings.change({ moveTime: 100, hideEnemyMoves: false })).toBe(true)
  expect(JSON.parse(storeMap.get(MAP_SETTINGS_KEY))).toEqual({
    moveTime: 100,
    hideEnemyMoves: false,
  })

  settings.observe({ moveTime: 100, enemyMoveTime: 100 })

  expect(settings.current.pending).toBe(false)
})

it('handles unavailable or failing storage gracefully', () => {
  const brokenStorage = {
    getItem: () => {
      throw new Error('blocked')
    },
    setItem: () => {
      throw new Error('quota')
    },
  }

  vi.stubGlobal('localStorage', brokenStorage)

  const sent: MapSettings[] = []
  const settings = createMapSettings({ send: (payload) => sent.push(payload) })

  settings.observe({ moveTime: 50, enemyMoveTime: -1 })

  expect(settings.current).toEqual({
    moveTime: 50,
    hideEnemyMoves: true,
    ready: true,
    pending: false,
  })
  expect(settings.change({ moveTime: 0 })).toBe(false)
  expect(sent).toEqual([{ moveTime: 0, hideEnemyMoves: true }])

  const fallback = createMapSettings()

  expect(fallback.current.moveTime).toBe(150)
})

it('refuses to send a setting without a sender', () => {
  const storage = {
    getItem: () => JSON.stringify({ moveTime: 25, hideEnemyMoves: false }),
    setItem: vi.fn(),
  }
  const settings = createMapSettings({ storage })

  settings.observe('not a native state')

  expect(settings.current.ready).toBe(false)
  expect(() => settings.observe({ moveTime: 150, enemyMoveTime: 150 })).toThrow(
    TypeError,
  )
  expect(() => settings.change({ moveTime: 50 })).toThrow(TypeError)
  expect(storage.setItem).toHaveBeenCalledOnce()
})
