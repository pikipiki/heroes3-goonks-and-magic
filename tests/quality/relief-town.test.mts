import { afterEach, expect, it, vi } from 'vitest'

import { openReliefTown } from '../../generated/web/relief/town/relief-town.mjs'
import { followDrag } from '../../generated/web/relief/town/drag-view.mjs'
import {
  createFakeContext,
  createFakePage,
} from './relief/graphics-fixtures.mts'
import { createPaper } from './relief/paper-fixtures.mts'
import { stubPictures } from './relief/picture-fixtures.mts'
import { FORT, HALL } from './relief/town-fixtures.mts'

import type {
  ReliefTown,
  TownReading,
} from '../../src/browser/relief/contracts/town.types.mts'

const PAPER_SIZE = { width: 256, height: 256 }
const EIGHTH = { id: 88, site: 'dwellingLvl8', artKey: 'dwellingUpLvl8' }

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function readTown(): TownReading {
  const buildings = [HALL, FORT, EIGHTH]

  return { buildings, weekday: 1, hovered: undefined }
}

function measure(): number {
  return 40
}

function openTown({
  hasGraphics = true,
  hasPictures = true,
  faction = 'castle',
} = {}) {
  const asked = stubPictures(() => Promise.resolve(hasPictures))
  const { context } = createFakeContext()
  const page = createFakePage((kind) => {
    if (kind === '2d') {
      return createPaper(PAPER_SIZE).context
    }

    return hasGraphics ? context : null
  })
  const listeners = new Map<string, AbortSignal>()
  const onShown = vi.fn()
  const onLeave = vi.fn()

  function addEventListener(
    name: string,
    _listener: () => void,
    { signal }: { readonly signal: AbortSignal },
  ): void {
    listeners.set(name, signal)
  }

  const town: ReliefTown | undefined = openReliefTown({
    host: { ...page.host, addEventListener },
    faction,
    quality: 'light',
    read: readTown,
    onShown,
    onLeave,
  })

  function isFollowed(): boolean {
    return listeners.get('click')?.aborted === false
  }

  return { asked, town, onShown, onLeave, isFollowed }
}

it('shows the Castle town, names its buildings and closes', async () => {
  const { asked, town, onShown, isFollowed } = openTown()

  await vi.waitFor(() => {
    expect(town?.isReady()).toBe(true)
  })

  expect(onShown).not.toHaveBeenCalled()

  town?.wake()

  expect(onShown).toHaveBeenCalledWith(true)

  const placed = town?.place(
    [
      { ...HALL, label: 'Capitol' },
      { ...EIGHTH, label: 'Eighth' },
      { ...FORT, artKey: 'unknown', label: 'Unknown' },
    ],
    { width: 390, height: 844, measure },
  )

  expect(placed?.map(({ label }) => label).sort()).toEqual([
    'Capitol',
    'Eighth',
  ])
  expect(asked).toHaveLength(9)
  expect(isFollowed()).toBe(true)

  town?.close()

  expect(isFollowed()).toBe(false)
})

it('stops following the finger when a picture is missing', async () => {
  vi.spyOn(console, 'error').mockReturnValue(undefined)

  const { onLeave, isFollowed } = openTown({ hasPictures: false })

  await vi.waitFor(() => {
    expect(onLeave).toHaveBeenCalledOnce()
  })

  expect(isFollowed()).toBe(false)
})

it('gives up at once without 3D graphics', () => {
  const { town } = openTown({ hasGraphics: false })

  expect(town).toBeUndefined()
})

it('gives up at once for a town without a 3D view', () => {
  const { town, onLeave } = openTown({ faction: 'unknown' })

  expect(town).toBeUndefined()
  expect(onLeave).toHaveBeenCalledWith('failed')
})

it('leans with a drag and ignores the click that ends it', () => {
  const listeners = new Map<string, (event: object) => void>()
  const push = vi.fn()
  const stopPropagation = vi.fn()

  function addEventListener(
    name: string,
    listener: (event: object) => void,
  ): void {
    listeners.set(name, listener)
  }

  const host = { addEventListener }

  followDrag(host, push, new AbortController().signal)
  listeners.get('pointerdown')?.({})
  listeners.get('pointermove')?.({ buttons: 0, movementX: 90, movementY: 0 })
  listeners.get('click')?.({ stopPropagation })

  expect(push).not.toHaveBeenCalled()
  expect(stopPropagation).not.toHaveBeenCalled()

  listeners.get('pointermove')?.({ buttons: 1, movementX: 20, movementY: -10 })
  listeners.get('click')?.({ stopPropagation })
  listeners.get('click')?.({ stopPropagation })

  expect(push).toHaveBeenCalledWith({ x: -0.2, y: -0.1 })
  expect(stopPropagation).toHaveBeenCalledOnce()
})

it('takes the distant view of another town from its portrait', async () => {
  const { asked, town } = openTown({ faction: 'tower' })

  await vi.waitFor(() => {
    expect(town?.isReady()).toBe(true)
  })

  expect(asked).toHaveLength(7)
  expect(asked.some((address) => address.endsWith('far.webp'))).toBe(false)

  town?.close()
})

it('reads the Goonk landscape already used by the flat town', async () => {
  const { asked, town } = openTown({ faction: 'goonk' })

  await vi.waitFor(() => {
    expect(town?.isReady()).toBe(true)
  })

  const landscapes = asked.filter((address) => address.includes('portrait'))

  expect(landscapes).toHaveLength(1)
  expect(landscapes[0]).toMatch(/\/town\/portrait-v2\.webp$/)

  town?.close()
})
