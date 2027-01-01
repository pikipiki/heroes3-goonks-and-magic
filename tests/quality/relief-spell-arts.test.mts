import { expect, it, vi } from 'vitest'

import { createArtLibrary } from '../../generated/web/relief/spells/art/art-library.mjs'
import { createArtPass } from '../../generated/web/relief/spells/art/art-pass.mjs'
import { createArtSheet } from '../../generated/web/relief/spells/art/art-sheet.mjs'
import { archiveBytes, stripBytes } from './relief/art-fixtures.mts'
import { createFakeContext } from './relief/graphics-fixtures.mts'

import type { Vector } from '../../src/browser/relief/contracts/relief.types.mts'
import type {
  ArtFrames,
  ArtSheet,
  ArtStance,
  ArtStrip,
  GameFiles,
  SpellArt,
  StagedArt,
} from '../../src/browser/relief/spells/art/spell-art.types.mts'
import type * as Archives from '../../src/browser/relief/spells/art/game-archive.mts'
import type * as Places from '../../src/browser/relief/spells/art/art-places.mts'
import type * as Reliefs from '../../src/browser/relief/spells/art/art-relief.mts'
import type * as Strips from '../../src/browser/relief/spells/art/art-strip.mts'
import type { DrawnFrame, StoredFile } from './relief/art-fixtures.mts'

const { openGameArchive } = await vi.importActual<typeof Archives>(
  '../../generated/web/relief/spells/art/game-archive.mjs',
)
const { artFrames, artNumbers, NUMBERS_PER_ART } = await vi.importActual<
  typeof Places
>('../../generated/web/relief/spells/art/art-places.mjs')
const { paintCell } = await vi.importActual<typeof Reliefs>(
  '../../generated/web/relief/spells/art/art-relief.mjs',
)
const { readFrame, readStrip } = await vi.importActual<typeof Strips>(
  '../../generated/web/relief/spells/art/art-strip.mjs',
)

const SIZE = { width: 4, height: 3 }
const DRAWN: DrawnFrame = {
  left: 1,
  top: 1,
  lines: [
    [20, 30],
    [20, 20],
  ],
}
const PLACE: Vector = [300, 0, 200]
const PLACES = [PLACE]
const SHIELD: SpellArt = {
  file: 'SHIELD',
  stance: 'upright',
  scale: 1,
  glow: 0,
  thick: 9,
}

function createFiles(stored: readonly StoredFile[]): GameFiles {
  const bytes = archiveBytes(stored)
  const empty = archiveBytes([])

  function open(path: string): object {
    return path.endsWith('H3sprite.lod') ? [bytes] : [empty]
  }

  function read(
    stream: object,
    target: Uint8Array,
    offset: number,
    length: number,
    position: number,
  ): number {
    const source: unknown = Reflect.get(stream, 0)

    if (source instanceof Uint8Array) {
      target.set(source.subarray(position, position + length), offset)
    }

    return length
  }

  const close = vi.fn()

  return { open, read, close }
}

function shieldFile(isPacked = true, name = 'Shield.def'): StoredFile {
  const bytes = stripBytes(SIZE, [DRAWN, DRAWN])

  return { name, bytes, isPacked }
}

function createSheet(count = 16, ready = count): ArtSheet {
  const size = { detail: 2, columns: 4, rows: 4, width: 120, height: 160 }
  const texture = {}
  const advance = vi.fn()
  const painted = vi.fn(() => ready)

  return { ...size, count, texture, advance, painted }
}

function stagedArt(stance: ArtStance = 'upright', moment = 0.4): StagedArt {
  const drawing = { ...SHIELD, stance }

  return { drawing, places: PLACES, age: moment }
}

it('finds a drawing in the archives of the game', () => {
  const plain = shieldFile(false)
  const files = createFiles([plain, shieldFile(true, 'SIXTEENLETTERS.D')])
  const archive = openGameArchive(files)

  expect(archive.find('SHIELD')).toEqual(plain.bytes)
  expect(archive.find('SHIELD')).toEqual(plain.bytes)
  expect(archive.find('UNKNOWN')).toBeUndefined()
  expect(files.close).toHaveBeenCalled()
})

it('reads the pictures of a drawing', () => {
  const strip = readStrip(stripBytes(SIZE, [DRAWN]))
  const frame = readFrame(strip, 0)

  expect(strip).toMatchObject({ ...SIZE })
  expect(strip.starts).toHaveLength(1)
  expect(frame).toMatchObject({ left: 1, top: 1, width: 2, height: 2 })
  expect([...frame.pixels]).toEqual([20, 30, 20, 20])
})

it('unpacks the repeated colours and leaves the shadows out', () => {
  const bytes = stripBytes(SIZE, [{ ...DRAWN, lines: [[1, 2, 3, 4]] }])
  const strip = readStrip(bytes)
  const [start = 0] = strip.starts

  bytes.set([40, 1, 5, 1], start + 36)

  expect([...readFrame(strip, 0).pixels]).toEqual([40, 40, 0, 0])
})

it('leaves a drawing written in another form empty', () => {
  const strip = readStrip(stripBytes(SIZE, [DRAWN], 3))

  expect([...readFrame(strip, 0).pixels]).toEqual([0, 0, 0, 0])
  expect(readFrame(strip, 9)).toMatchObject({ width: 0, height: 0 })
})

it('gives a thickness to the drawing and smooths its steps', () => {
  const wide = Array.from({ length: 30 }, () => 60)
  const lines = Array.from({ length: 30 }, () => wide)
  const strip = readStrip(
    stripBytes({ width: 30, height: 30 }, [{ left: 0, top: 0, lines }]),
  )
  const { width, height, bytes } = paintCell(strip, readFrame(strip, 0), 3, 2)
  const heights = bytes.filter((_byte, index) => index % 4 === 3)
  const middle = heights[width * (height / 2) + width / 2] ?? 0
  const edge = heights[width * (height / 2) + 6] ?? 0

  expect([width, height]).toEqual([72, 72])
  expect(heights[0]).toBe(0)
  expect(edge).toBeGreaterThan(0)
  expect(middle).toBeGreaterThan(edge)
  expect(bytes[(width * (height / 2) + width / 2) * 4]).toBe(60)
})

it('rounds the corners of a slanted line', () => {
  const lines = [
    [50, 0, 0],
    [0, 50, 0],
    [50, 0, 50],
  ]
  const strip = readStrip(
    stripBytes({ width: 3, height: 3 }, [{ left: 0, top: 0, lines }]),
  )
  const { bytes } = paintCell(strip, readFrame(strip, 0), 1, 2)
  const solid = bytes.filter((byte, index) => index % 4 === 3 && byte > 0)

  expect(solid.length).toBeGreaterThan(16)
})

it('paints one picture of the sheet at a time', () => {
  const { context, named } = createFakeContext()
  const strip: ArtStrip = readStrip(stripBytes(SIZE, [DRAWN, DRAWN]))
  const sheet: ArtSheet = createArtSheet(context, strip)

  expect(sheet).toMatchObject({ columns: 2, rows: 1, width: 20, height: 18 })

  sheet.advance()

  expect(sheet.painted()).toBe(1)

  sheet.advance()
  sheet.advance()

  expect(sheet.painted()).toBe(2)
  expect(named('texSubImage2D')).toHaveLength(2)
})

it('keeps the large drawings at their own size', () => {
  const { context, named } = createFakeContext()
  const strip = readStrip(stripBytes({ width: 150, height: 150 }, [DRAWN]))
  const sheet: ArtSheet = createArtSheet(context, strip)

  sheet.advance()

  expect(sheet).toMatchObject({ detail: 1, width: 156, height: 156 })
  expect(named('texSubImage2D')[0]?.slice(4, 6)).toEqual([156, 156])
})

it('loads each drawing once and keeps the last six', async () => {
  const { context, named } = createFakeContext()
  const fileNames = ['A', 'B', 'C', 'D', 'E', 'F', 'G']
  const packed = shieldFile().bytes
  const find = vi.fn((name: string) => {
    if (name === 'BROKEN') {
      throw new Error('unreadable')
    }

    return name === 'MISSING' ? undefined : packed
  })
  const findSheet = createArtLibrary(context, { find })

  for (const name of [...fileNames, 'BROKEN', 'MISSING']) {
    expect(findSheet(name)).toBeUndefined()
    expect(findSheet(name)).toBeUndefined()
  }

  await vi.waitFor(() => {
    expect(findSheet('A')).toBeDefined()
  })

  for (const name of fileNames) {
    expect(findSheet(name)).toBe(findSheet(name))
  }

  expect(findSheet('BROKEN')).toBeUndefined()
  expect(findSheet('MISSING')).toBeUndefined()
  expect(find).toHaveBeenCalledTimes(fileNames.length + 2)
  expect(named('deleteTexture')).toHaveLength(1)
})

it('follows the pictures of the original animation', () => {
  const frames = artFrames(createSheet(), 0.62)

  expect(artFrames(createSheet(), -0.1)).toBeUndefined()
  expect(artFrames(createSheet(), 1.5)).toBeUndefined()
  expect(artFrames(createSheet(16, 0), 0.1)).toBeUndefined()
  expect(artFrames(createSheet(16, 2), 1)).toMatchObject({
    current: 1,
    next: 1,
  })
  expect(frames?.next).toBe((frames?.current ?? 0) + 1)
  expect(frames?.shown).toBe(1)
  expect(artFrames(createSheet(), 0.03)?.shown).toBeCloseTo(0.25)
})

it('stands a drawing upright, on the ground or flat', () => {
  const frames: ArtFrames = { current: 1, next: 2, blend: 0.5, shown: 1 }
  const sheet = createSheet()
  const upright = artNumbers(stagedArt(), sheet, frames)
  const ground = artNumbers(stagedArt('ground'), sheet, frames)
  const flat = artNumbers(stagedArt('flat'), sheet, frames)

  expect(upright).toHaveLength(NUMBERS_PER_ART)
  expect(upright[1]).toBe(62)
  expect(upright[3]).not.toBe(0)
  expect(ground[1]).toBe(40)
  expect(flat[1]).toBe(9)
  expect(flat[3]).toBeCloseTo(0)
  expect(flat[11]).toBe(1)
})

it('draws the spells whose drawing is ready', async () => {
  const { context, named } = createFakeContext()
  const draw = createArtPass(context, {}, createFiles([shieldFile()]))

  draw([stagedArt()])

  expect(named('drawArraysInstanced')).toHaveLength(0)

  await vi.waitFor(() => {
    draw([stagedArt()])

    expect(named('drawArraysInstanced')).toHaveLength(1)
  })

  draw([stagedArt('upright', 9)])

  expect(named('drawArraysInstanced')).toHaveLength(1)
})

it('paints a picture of the drawing only when it is about to show', async () => {
  const { context, named } = createFakeContext()
  const frames = Array.from({ length: 16 }, () => DRAWN)
  const bytes = stripBytes(SIZE, frames)
  const files = createFiles([{ name: 'SHIELD.DEF', bytes, isPacked: true }])
  const draw = createArtPass(context, {}, files)

  await vi.waitFor(() => {
    draw([stagedArt('upright', 0)])

    expect(named('drawArraysInstanced').length).toBeGreaterThan(8)
  })

  expect(named('texSubImage2D')).toHaveLength(3)
})

it('draws nothing more when the files of the game are out of reach', () => {
  const { context, named } = createFakeContext()
  const draw = createArtPass(context, {}, undefined)

  draw([stagedArt()])

  expect(named('drawArraysInstanced')).toHaveLength(0)
})
