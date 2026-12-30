import { afterEach, expect, it, vi } from 'vitest'

import {
  RELIEF_PREFERENCE_EVENT,
  reliefPreferences,
  reliefQualityIn,
  saveReliefPreferences,
} from '../../generated/web/relief-preferences.mjs'

import type { ReliefPreferences } from '../../src/browser/relief-preferences.types.mts'

const TOWN_ONLY: ReliefPreferences = {
  choice: 'high',
  places: { town: true, battle: false, map: false },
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

function refuse(): never {
  throw new Error('storage refused')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

it('is off until the player asks for it', () => {
  const preferences = reliefPreferences(memory())

  expect(preferences.choice).toBe('off')
  expect(reliefQualityIn(preferences, 'town')).toBeUndefined()
})

it('remembers the quality and the screens, and tells the game', () => {
  const storage = memory()
  const announce = vi.fn<(event: Event) => boolean>()

  vi.stubGlobal('dispatchEvent', announce)
  saveReliefPreferences(TOWN_ONLY, storage)

  const preferences = reliefPreferences(storage)

  expect(preferences).toEqual(TOWN_ONLY)
  expect(reliefQualityIn(preferences, 'town')).toBe('high')
  expect(reliefQualityIn(preferences, 'battle')).toBeUndefined()
  expect(announce.mock.lastCall?.[0].type).toBe(RELIEF_PREFERENCE_EVENT)
})

it('uses the storage of the browser by default', () => {
  vi.stubGlobal('localStorage', memory())
  vi.stubGlobal('dispatchEvent', vi.fn())
  saveReliefPreferences({ ...TOWN_ONLY, choice: 'light' })

  expect(reliefPreferences().choice).toBe('light')
})

it('stays off when the browser refuses its storage', () => {
  const announce = vi.fn()
  const refused = { getItem: refuse, setItem: refuse }

  vi.stubGlobal('dispatchEvent', announce)
  saveReliefPreferences(TOWN_ONLY, refused)

  expect(reliefPreferences(refused).choice).toBe('off')
  expect(announce).not.toHaveBeenCalled()
})
