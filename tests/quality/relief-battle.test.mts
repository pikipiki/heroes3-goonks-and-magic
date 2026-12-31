import { afterEach, expect, it, vi } from 'vitest'

import { createLiveTexture } from '../../generated/web/relief/battle/live-texture.mjs'
import { openReliefBattle } from '../../generated/web/relief/battle/relief-battle.mjs'
import {
  createPixels,
  createReading,
  DRAGON,
  PIKEMAN,
  SIEGE,
} from './relief/battle-fixtures.mts'
import {
  createFakeContext,
  createFakePage,
} from './relief/graphics-fixtures.mts'
import { createPaper } from './relief/paper-fixtures.mts'

import type {
  BattleReading,
  ReliefBattle,
} from '../../src/browser/relief/contracts/battle.types.mts'

const PHONE = { width: 390, height: 656 }

const TORCH_LIGHT = Math.fround(3.6)
const SCENE_LIMIT = 200

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

function paintSpell(): readonly number[] {
  return [255, 200, 90, 255]
}

function openBattle({ hasGraphics = true } = {}) {
  const { context, named } = createFakeContext()
  const page = createFakePage((kind) => {
    if (kind === '2d') {
      return createPaper({ width: 256, height: 256 }).context
    }

    return hasGraphics ? context : null
  })
  const onShown = vi.fn()
  const onLeave = vi.fn()
  let reading: BattleReading | undefined

  function read(): BattleReading | undefined {
    return reading
  }

  function change(next: BattleReading): void {
    reading = next
  }

  const battle: ReliefBattle | undefined = openReliefBattle({
    host: page.host,
    quality: 'high',
    read,
    onShown,
    onLeave,
  })

  return { battle, page, named, change, onShown, onLeave }
}

const ONLY_PIKEMAN = { troops: [PIKEMAN], kept: [], isFilmed: false }

it('draws the field, the shadows, the troops and the spells', async () => {
  const { battle, page, named, change, onShown } = openBattle()

  await vi.waitFor(() => {
    expect(battle?.isReady()).toBe(true)
  })
  battle?.wake()

  expect(onShown).toHaveBeenCalledWith(true)
  expect(named('drawArraysInstanced')).toHaveLength(0)
  expect(battle?.place(ONLY_PIKEMAN, PHONE)).toBeUndefined()

  change(createReading())
  page.advance(16, 16)

  const drawn = named('drawArraysInstanced')

  expect(drawn.map((order) => order.at(-1))).toEqual([3, 3, 1, 1, 1])
  expect(battle?.place(ONLY_PIKEMAN, PHONE)?.areas).toHaveLength(1)

  const effectPixels = createPixels(400, 300, paintSpell)

  change(
    createReading({
      effects: { picture: effectPixels, version: 2 },
      effectPixels,
    }),
  )
  page.changeSize()
  page.advance(16, 16)

  expect(named('drawArraysInstanced')).toHaveLength(8)

  page.advance(16, 16)

  expect(named('drawArraysInstanced').length).toBeGreaterThan(8)

  battle?.close()

  expect(page.isShown()).toBe(false)
})

it('draws a known spell in volume and leaves its flat picture out', async () => {
  const { battle, page, named, change } = openBattle()
  const effectPixels = createPixels(400, 300, paintSpell)
  const spell = {
    name: 'Frost Ring',
    centre: { x: 146, y: 300 },
    places: [{ x: 146, y: 300 }],
  }

  await vi.waitFor(() => {
    expect(battle?.isReady()).toBe(true)
  })
  battle?.wake()
  change(
    createReading({
      spell,
      effects: { picture: effectPixels, version: 2 },
      effectPixels,
    }),
  )
  page.advance(16, 16)
  page.advance(16, 16)

  const counts = named('drawArraysInstanced').map((order) =>
    Number(order.at(-1)),
  )
  const [crystals = 0, glows = 0, sparks = 0] = counts.slice(-3)

  expect(crystals).toBeGreaterThan(1)
  expect(glows).toBeGreaterThan(1)
  expect(sparks).toBeGreaterThan(1)
  expect(named('texImage2D')).not.toContainEqual(
    expect.arrayContaining([effectPixels]),
  )
})

it('keeps the usual picture of a spell without a shape', async () => {
  const { battle, page, named, change } = openBattle()
  const effectPixels = createPixels(400, 300, paintSpell)
  const spell = { name: 'Unwritten spell', centre: undefined, places: [] }

  await vi.waitFor(() => {
    expect(battle?.isReady()).toBe(true)
  })
  battle?.wake()
  change(
    createReading({
      spell,
      effects: { picture: effectPixels, version: 2 },
      effectPixels,
    }),
  )
  page.advance(16, 16)

  expect(named('texImage2D')).toContainEqual(
    expect.arrayContaining([effectPixels]),
  )
})

it('draws the standing obstacles with the troops', async () => {
  const { battle, page, named, change } = openBattle()
  const picture = { picture: createPixels(40, 20, paintSpell), version: 5 }
  const shape = { w: 30, h: 20, isRagged: false }
  const pieces = [{ ...DRAGON, name: 'scenery-1', cut: shape }]

  await vi.waitFor(() => {
    expect(battle?.isReady()).toBe(true)
  })
  battle?.wake()
  change(
    createReading({ scenery: { field: 'core:grass_hills', pieces, picture } }),
  )
  page.advance(16, 16)

  const counts = named('drawArraysInstanced').map((order) => order.at(-1))

  expect(counts.slice(0, 2)).toEqual([4, 4])
  expect(named('uniform2f').map((order) => order.slice(1))).toContainEqual([
    40, 20,
  ])
})

it('shows the troops through the castle', async () => {
  const { battle, page, named, change } = openBattle()

  await vi.waitFor(() => {
    expect(battle?.isReady()).toBe(true)
  })
  battle?.wake()
  change(createReading({ kept: ['1', '3'], siege: SIEGE }))
  page.advance(16, 16)

  const counts = named('drawArraysInstanced').map((order) => order.at(-1))
  const orders = named('depthFunc').map(([order]) => order)

  expect(counts).toEqual([3, 3, 3, 1, 1, 1])
  expect(new Set(orders).size).toBe(2)
})

it.each([
  ['lights a torch at the gate when night falls', 7, true],
  ['leaves the gate without a torch by day', 2, false],
])('%s', async (_title, weekday, isLit) => {
  const { battle, page, named, change } = openBattle()

  await vi.waitFor(() => {
    expect(battle?.isReady()).toBe(true)
  })
  battle?.wake()
  change(createReading({ weekday, siege: SIEGE }))
  page.advance(16, 16)

  const blocks = named('bufferData').map(([, block]) => block)
  const scenes = blocks
    .filter((block) => block instanceof Float32Array)
    .filter(({ length }) => length < SCENE_LIMIT)
  const hasTorch = scenes.some((scene) => scene.includes(TORCH_LIGHT))

  expect(hasTorch).toBe(isLit)
})

it('gives up at once without 3D graphics', () => {
  const { battle, onLeave } = openBattle({ hasGraphics: false })

  expect(battle).toBeUndefined()
  expect(onLeave).toHaveBeenCalledWith('webgl')
})

it('sends a picture again only when it changes', () => {
  const { context, named } = createFakeContext()
  const { send } = createLiveTexture(context)
  const picture = createPixels(8, 6, paintSpell)
  const larger = createPixels(16, 6, paintSpell)

  send({ picture, version: 1 })
  send({ picture, version: 1 })
  send({ picture, version: 2 })
  send({ picture: larger, version: 3 })

  expect(named('texImage2D')).toHaveLength(2)
  expect(named('texSubImage2D')).toHaveLength(1)
  expect(named('generateMipmap')).toHaveLength(0)
})
