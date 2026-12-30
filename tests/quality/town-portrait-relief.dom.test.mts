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
} from './town-portrait-fixtures.mjs'

import type {
  CastleTownOptions,
  PlacedTargets,
} from '../../src/browser/relief/contracts/town.types.mts'

interface CanvasElementDouble {
  readonly prototype: { getContext(): object | null }
}

declare const HTMLCanvasElement: CanvasElementDouble

interface PaintedTown {
  readonly portrait: {
    readonly prepare: (state: object) => void
    readonly paint: (
      pen: object,
      width: number,
      height: number,
      state: object,
      enabled: boolean,
    ) => boolean
  }
}

const { openCastleTown } = vi.hoisted(() => ({ openCastleTown: vi.fn() }))

vi.mock('../../generated/web/relief/town/castle-town.mjs', () => ({
  openCastleTown,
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
  const opened: CastleTownOptions[] = []
  const place = vi.fn((buildings: readonly object[], _size: PlacedTargets) =>
    buildings.map((building) => ({ ...building, ...PLACED })),
  )

  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context)
  openCastleTown.mockImplementation((options: CastleTownOptions) => {
    opened.push(options)

    return { place, close: vi.fn() }
  })
  const view: PaintedTown = mountPortrait(createTownPortrait, TOWN)
  const { portrait } = view

  portrait.prepare(TOWN)
  await loadAll()
  portrait.paint(context, 390, 700, TOWN, true)
  await vi.waitFor(() => {
    expect(opened).toHaveLength(1)
  })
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
