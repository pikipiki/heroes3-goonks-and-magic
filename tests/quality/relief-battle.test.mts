import { afterEach, expect, it, vi } from 'vitest'

import { createLiveTexture } from '../../generated/web/relief/battle/live-texture.mjs'
import { openReliefBattle } from '../../generated/web/relief/battle/relief-battle.mjs'
import {
  createPixels,
  createReading,
  DRAGON,
  DRAWN_PIECES,
  PIKEMAN,
  SIEGE_CELLS,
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

it('draws the field, the shadows, the troops and the spells', async () => {
  const { battle, page, named, change, onShown } = openBattle()

  await vi.waitFor(() => {
    expect(battle?.isReady()).toBe(true)
  })
  battle?.wake()

  expect(onShown).toHaveBeenCalledWith(true)
  expect(named('drawArraysInstanced')).toHaveLength(0)
  expect(battle?.place([PIKEMAN], PHONE)).toBeUndefined()

  change(createReading())
  page.advance(16, 16)

  const drawn = named('drawArraysInstanced')

  expect(drawn.map((order) => order.at(-1))).toEqual([3, 3])
  expect(battle?.place([PIKEMAN], PHONE)?.areas).toHaveLength(1)

  const effectPixels = createPixels(400, 300, paintSpell)

  change(
    createReading({
      effects: { picture: effectPixels, version: 2 },
      effectPixels,
    }),
  )
  page.changeSize()
  page.advance(16, 16)

  expect(named('drawArraysInstanced')).toHaveLength(4)

  battle?.close()

  expect(page.isShown()).toBe(false)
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

  expect(counts).toEqual([4, 4])
  expect(named('uniform2f').map((order) => order.slice(1))).toContainEqual([
    40, 20,
  ])
})

it('draws the walls between the troops', async () => {
  const { battle, page, named, change } = openBattle()
  const picture = { picture: createPixels(8, 6, paintSpell), version: 5 }
  const cells = SIEGE_CELLS

  await vi.waitFor(() => {
    expect(battle?.isReady()).toBe(true)
  })
  battle?.wake()
  change(
    createReading({
      kept: ['1', '3'],
      siege: { cells, picture, drawn: undefined },
    }),
  )
  page.advance(16, 16)

  const counts = named('drawArraysInstanced').map((order) => order.at(-1))
  const [walls] = counts

  expect(counts).toEqual([walls, 1, 2, 1, walls, 2])
  expect(walls).toBeGreaterThan(9)
})

it('draws the walls of the engine on a phone held sideways', async () => {
  const { battle, page, named, change } = openBattle()
  const picture = { picture: createPixels(8, 6, paintSpell), version: 5 }
  const siege = { cells: SIEGE_CELLS, picture, drawn: DRAWN_PIECES }

  await vi.waitFor(() => {
    expect(battle?.isReady()).toBe(true)
  })
  battle?.wake()
  change(createReading({ isWide: true, siege }))
  page.advance(16, 16)

  const [walls] = named('drawArraysInstanced').map((order) => order.at(-1))

  expect(walls).toBe(4)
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
