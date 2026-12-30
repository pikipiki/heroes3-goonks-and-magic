import { expect, it } from 'vitest'
import {
  readCreaturePortrait,
  readDefFrame,
} from '../../scripts/era-bridge/def-frame.mjs'

import type { DefFrame } from './scripts-era-bridge-def-frame.test.types.mts'

function buildDef(frames: DefFrame[]): Buffer {
  const header = Buffer.alloc(784)

  header.writeUInt32LE(1, 12)

  const reserved: [number, number, number][] = [
    [0, 255, 255],
    [255, 150, 255],
    [255, 100, 255],
    [255, 50, 255],
    [255, 0, 255],
    [255, 255, 0],
    [180, 0, 255],
    [0, 255, 0],
  ]

  reserved.forEach((rgb, index) => {
    header[16 + index * 3] = rgb[0]
    header[16 + index * 3 + 1] = rgb[1]
    header[16 + index * 3 + 2] = rgb[2]
  })
  header[16 + 10 * 3] = 100
  header[16 + 10 * 3 + 1] = 150
  header[16 + 10 * 3 + 2] = 200

  const groupHeader = Buffer.alloc(16 + frames.length * 17)

  groupHeader.writeUInt32LE(frames.length, 4)

  let offset = 784 + groupHeader.length
  const bodyBuffers: Buffer[] = []

  frames.forEach((frame, index) => {
    groupHeader.write(frame.name, 16 + index * 13, 13, 'latin1')
    groupHeader.writeUInt32LE(offset, 16 + frames.length * 13 + index * 4)

    const frameHead = Buffer.alloc(32)

    frameHead.writeUInt32LE(frame.format, 4)
    frameHead.writeUInt32LE(frame.fullWidth, 8)
    frameHead.writeUInt32LE(frame.fullHeight, 12)
    frameHead.writeUInt32LE(frame.width, 16)
    frameHead.writeUInt32LE(frame.height, 20)
    frameHead.writeInt32LE(frame.left ?? 0, 24)
    frameHead.writeInt32LE(frame.top ?? 0, 28)

    const block = Buffer.concat([frameHead, frame.data])

    bodyBuffers.push(block)
    offset += block.length
  })

  return Buffer.concat([header, groupHeader, ...bodyBuffers])
}

function sampleFrames(): [DefFrame, DefFrame, DefFrame, DefFrame] {
  const fmt0 = {
    name: 'f0.pcx',
    format: 0,
    fullWidth: 2,
    fullHeight: 1,
    width: 2,
    height: 1,
    data: Buffer.from([0, 10]),
  }
  const fmt1Head = Buffer.alloc(4)

  fmt1Head.writeUInt32LE(4, 0)

  const fmt1 = {
    name: 'f1.pcx',
    format: 1,
    fullWidth: 2,
    fullHeight: 1,
    width: 2,
    height: 1,
    data: Buffer.concat([fmt1Head, Buffer.from([1, 0, 255, 0, 10])]),
  }
  const fmt2Head = Buffer.alloc(2)

  fmt2Head.writeUInt16LE(2, 0)

  const fmt2 = {
    name: 'CPrL200X.pcx',
    format: 2,
    fullWidth: 2,
    fullHeight: 1,
    width: 2,
    height: 1,
    data: Buffer.concat([fmt2Head, Buffer.from([(7 << 5) | 1, 10, 1])]),
  }
  const fmt3Head = Buffer.alloc(2)

  fmt3Head.writeUInt16LE(2, 0)

  const fmt3 = {
    name: 'badname.pcx',
    format: 3,
    fullWidth: 2,
    fullHeight: 1,
    width: 2,
    height: 1,
    data: Buffer.concat([fmt3Head, Buffer.from([(1 << 5) | 1])]),
  }

  return [fmt0, fmt1, fmt2, fmt3]
}

it('decodes DEF formats 0, 1, 2 and 3 and reads creature portraits', () => {
  const defBytes = buildDef(sampleFrames())

  expect(readDefFrame(defBytes, 0).rgba[7]).toBe(255)
  expect(readDefFrame(defBytes, 1).rgba[3]).toBe(64)
  expect(readDefFrame(defBytes, 2).name).toBe('CPrL200X.pcx')
  expect(readDefFrame(defBytes, 3).rgba[3]).toBe(64)
  expect(readCreaturePortrait(defBytes, 0).name).toBe('CPrL200X.pcx')
})

it('rejects malformed DEF headers, dimensions, run overruns and mismatched portraits', () => {
  const frames = sampleFrames()
  const defBytes = buildDef(frames)

  expect(() => readCreaturePortrait(defBytes, -1)).toThrow(TypeError)
  expect(() => readDefFrame('bad', 0)).toThrow(/expected buffer/)
  expect(() => readDefFrame(defBytes, 9)).toThrow(/missing frame/)

  const badGroup = Buffer.alloc(800)

  badGroup.writeUInt32LE(2000, 12)

  expect(() => readDefFrame(badGroup, 0)).toThrow(/too many groups/)

  const badCount = Buffer.alloc(820)

  badCount.writeUInt32LE(1, 12)
  badCount.writeUInt32LE(200000, 788)

  expect(() => readDefFrame(badCount, 0)).toThrow(/too many frames/)

  const shortNames = Buffer.alloc(805)

  shortNames.writeUInt32LE(1, 12)
  shortNames.writeUInt32LE(2, 788)

  expect(() => readDefFrame(shortNames, 0)).toThrow(/frame names outside/)

  const badDim = buildDef([
    {
      name: 'x',
      format: 9,
      fullWidth: 1,
      fullHeight: 1,
      width: 1,
      height: 1,
      data: Buffer.alloc(1),
    },
  ])

  expect(() => readDefFrame(badDim, 0)).toThrow(/invalid dimensions/)

  const overrun = buildDef([
    {
      name: 'o',
      format: 2,
      fullWidth: 2,
      fullHeight: 1,
      width: 2,
      height: 1,
      data: Buffer.from([2, 0, (1 << 5) | 5]),
    },
  ])

  expect(() => readDefFrame(overrun, 0)).toThrow(/run exceeds/)

  const manyFrames = Array.from({ length: 200 }, (unused, idx) => ({
    ...frames[0],
    name: idx === 199 ? 'wrong.pcx' : 'ok.pcx',
  }))

  expect(() => readCreaturePortrait(buildDef(manyFrames), 197)).toThrow(
    /Portrait name does not match/,
  )
})

it('rejects a truncated header, row offset and pixel payload at their checked reads', () => {
  const [uncompressed, , packed] = sampleFrames()

  expect(() => readDefFrame(Buffer.alloc(15), 0)).toThrow(
    '32-bit read outside file',
  )

  const shortRowOffset = buildDef([{ ...packed, data: Buffer.from([2]) }])

  expect(() => readDefFrame(shortRowOffset, 0)).toThrow(
    '16-bit read outside file',
  )

  const shortPixels = buildDef([{ ...uncompressed, data: Buffer.from([0]) }])

  expect(() => readDefFrame(shortPixels, 0)).toThrow('byte outside file')
})

it('validates raw dimensions and clips legacy portrait origins inside the canvas', () => {
  const [uncompressed] = sampleFrames()

  for (const dimensions of [{ width: 4097 }, { height: 4097 }]) {
    expect(() =>
      readDefFrame(buildDef([{ ...uncompressed, ...dimensions }]), 0, {
        legacyPortrait: true,
      }),
    ).toThrow(/invalid dimensions/)
  }

  for (const origin of [{ left: -1 }, { top: -1 }, { left: 1 }, { top: 1 }]) {
    const bytes = buildDef([{ ...uncompressed, ...origin }])

    expect(() => readDefFrame(bytes, 0)).toThrow(/frame outside canvas/)
    expect(readDefFrame(bytes, 0, { legacyPortrait: true }).rgba).toHaveLength(
      8,
    )
  }
})

it('shades the first eight portrait colors and keeps the others opaque', () => {
  const [uncompressed] = sampleFrames()
  const bytes = buildDef([{ ...uncompressed, data: Buffer.from([4, 10]) }])
  const { rgba } = readDefFrame(bytes, 0, { legacyPortrait: true })

  expect([...rgba]).toEqual([255, 0, 255, 128, 100, 150, 200, 255])
})
