import '@testing-library/jest-dom/vitest'
import { screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import {
  reliefPreferences,
  saveReliefPreferences,
} from '../../generated/web/relief-preferences.mjs'
import { createTownPortrait } from '../../generated/web/town-portrait.mjs'
import {
  FakeImage,
  loadAll,
  mountPortrait,
  paintContext,
} from './town-portrait-fixtures.mts'

import type {
  ReliefTownOptions,
  PlacedTargets,
} from '../../src/browser/relief/contracts/town.types.mts'

interface CanvasElementDouble {
  readonly prototype: { getContext(): object | null }
}

declare const HTMLCanvasElement: CanvasElementDouble

const { openReliefTown } = vi.hoisted(() => ({ openReliefTown: vi.fn() }))

vi.mock('../../generated/web/relief/town/relief-town.mjs', () => ({
  openReliefTown,
}))

const TOWN = {
  mode: 'town',
  townFaction: 'core:castle',
  day: 3,
  buildings: [
    { id: 5, key: 'core:tavern', name: 'Tavern', built: true, x: 1, y: 1 },
  ],
}
const PLACED = {
  hit: { x: 10, y: 20, w: 60, h: 50 },
  labelLines: ['Tavern'],
  labelHeight: 14,
  labelWidth: 40,
  labelLeft: 10,
  labelTop: 36,
}

beforeEach(() => {
  FakeImage.all = []
  FakeImage.decodeMode = 'resolve'
  vi.stubGlobal('Image', FakeImage)
  saveReliefPreferences({ ...reliefPreferences(), choice: 'high' })
})

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  localStorage.clear()
  document.body.replaceChildren()
})

it('places the names on the 3D town and leaves the usual picture', async () => {
  const context = paintContext()
  const opened: ReliefTownOptions[] = []
  const close = vi.fn()
  const wake = vi.fn()
  const isReady = vi.fn(() => false)
  const place = vi.fn((buildings: readonly object[], _size: PlacedTargets) =>
    buildings.map((building) => ({ ...building, ...PLACED })),
  )

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  openReliefTown.mockImplementation((options: ReliefTownOptions) => {
    opened.push(options)

    return { place, close, isReady, wake, rest: wake }
  })

  const { portrait } = mountPortrait(createTownPortrait, TOWN)

  portrait.prepare({ mode: 'map' }, true)
  await vi.waitFor(() => {
    expect(opened).toHaveLength(1)
  })

  portrait.prepare(TOWN, true)
  await loadAll()

  expect(portrait.prepare(TOWN, true)).toBe(false)

  isReady.mockReturnValue(true)

  expect(portrait.prepare(TOWN, true)).toBe(true)

  portrait.paint(context, 390, 700, TOWN, true)

  expect(context.drawImage).toHaveBeenCalled()

  opened[0]?.onShown(true)
  context.drawImage.mockClear()
  portrait.paint(context, 390, 700, TOWN, true)

  const button = screen.getByRole('button', { name: 'Tavern' })

  expect(context.drawImage).not.toHaveBeenCalled()
  expect(button).toHaveStyle({ left: '10px', top: '20px' })
  expect(within(button).getByText('Tavern')).toHaveStyle({
    left: '10px',
    top: '36px',
    width: '40px',
  })

  const size = place.mock.lastCall?.[1]

  expect(size?.width).toBe(390)
  expect(size?.measure('Tavern')).toBe(30)

  opened[0]?.onShown(false)
  portrait.paint(context, 390, 700, TOWN, true)

  expect(context.drawImage).toHaveBeenCalled()
  expect(screen.getAllByRole('button', { name: 'Tavern' })).toHaveLength(1)
})
