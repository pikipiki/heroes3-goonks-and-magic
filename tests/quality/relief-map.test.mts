import { afterEach, expect, it, vi } from 'vitest'

import { openReliefMap } from '../../generated/web/relief/map/relief-map.mjs'
import { mapRelief } from '../../generated/web/shown-map-relief.mjs'
import {
  createFakeContext,
  createFakePage,
} from './relief/graphics-fixtures.mts'
import { createWorldPacket, KIND } from './relief/map-fixtures.mts'
import { createFakePen } from './relief/picture-fixtures.mts'

import type {
  MapReading,
  ReliefMap,
} from '../../src/browser/relief/contracts/map.types.mts'

const PHONE = { width: 390, height: 656 }
const MIDDLE = { x: 195, y: 328 }

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function createMapReading(packets: readonly ArrayBuffer[]): MapReading {
  return {
    packets,
    span: 400,
    isWide: false,
    weekday: 3,
    mist: 'clouds',
    tilt: 'low',
    waves: 'gentle',
    weather: 'light',
  }
}

function openMap({ hasGraphics = true } = {}) {
  const { context, named } = createFakeContext()
  const page = createFakePage((kind, canvas) => {
    if (kind === '2d') {
      return createFakePen(canvas)
    }

    return hasGraphics ? context : null
  })
  const onShown = vi.fn()
  const onLeave = vi.fn()
  const start = vi.fn()
  let reading: MapReading | undefined

  function read(): MapReading | undefined {
    return reading
  }

  function change(next: MapReading): void {
    reading = next
  }

  const shownMap: ReliefMap | undefined = openReliefMap({
    host: page.host,
    quality: 'high',
    start,
    read,
    onShown,
    onLeave,
  })

  return { shownMap, page, named, change, start, onLeave }
}

it('draws the ground, the shadows and the objects', async () => {
  const { shownMap, page, named, change, start } = openMap()

  await vi.waitFor(() => {
    expect(shownMap?.isReady()).toBe(true)
  })
  shownMap?.wake()

  expect(start).toHaveBeenCalledOnce()
  expect(shownMap?.view()).toBe('loading')
  expect(shownMap?.centre()).toBeUndefined()
  expect(shownMap?.pick(MIDDLE, PHONE)).toBeUndefined()
  expect(shownMap?.ground(MIDDLE, PHONE)).toBeUndefined()

  change(createMapReading([createWorldPacket()]))
  page.advance(16, 16)

  expect(shownMap?.view()).toBe('relief')
  expect(shownMap?.centre()).toEqual({ x: 1024, y: 1024 })
  expect(shownMap?.pick(MIDDLE, PHONE)).toBeDefined()
  expect(shownMap?.ground(MIDDLE, PHONE)).toBeDefined()
  expect(named('drawArraysInstanced').length).toBeGreaterThan(0)

  shownMap?.close()

  expect(page.isShown()).toBe(false)
})

it('follows the hero underground and after a turn of the phone', async () => {
  const { shownMap, page, named, change } = openMap()

  await vi.waitFor(() => {
    expect(shownMap?.isReady()).toBe(true)
  })
  shownMap?.wake()
  change(createMapReading([createWorldPacket()]))
  page.advance(16, 16)

  const before = named('deleteTexture').length

  change(
    createMapReading([
      createWorldPacket({
        level: 1,
        centre: [640, 640],
        things: [[7, 0, 624, 624, 656, 656, 255, KIND.hero]],
      }),
    ]),
  )
  page.changeSize()
  page.advance(16, 16)

  expect(shownMap?.centre()).toEqual({ x: 640, y: 640 })
  expect(named('deleteTexture').length).toBeGreaterThan(before)
})

it('changes nothing outside of a browser', () => {
  expect(mapRelief.zoomFor(3, 2)).toBe(1.5)
})

it('gives up at once without 3D graphics', () => {
  const { shownMap, onLeave } = openMap({ hasGraphics: false })

  expect(shownMap).toBeUndefined()
  expect(onLeave).toHaveBeenCalledWith('webgl')
})
