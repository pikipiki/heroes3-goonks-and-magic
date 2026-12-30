import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import zlib from 'node:zlib'
import { afterEach, expect, it } from 'vitest'
import {
  BridgeError,
  creatureStats,
  readCreatureAnimationTable,
  readCreatureTable,
  readEraArchive,
  sourceFingerprint,
} from '../../scripts/era-bridge/resources.mjs'

import { required } from '../../src/browser/required-value.mts'

import type { ArchiveEntry } from './scripts-era-bridge-parsers.test.types.mts'

const temporaryDirs: string[] = []

function makeTempDir(): string {
  const dir = nodeFs.mkdtempSync(path.join(nodeOs.tmpdir(), 'goonk-era-test-'))

  temporaryDirs.push(dir)

  return dir
}

function buildArchive(entries: ArchiveEntry[]): Buffer {
  const headerSize = 92 + entries.length * 32
  const buffers: Buffer[] = []
  const dir = Buffer.alloc(headerSize)

  dir.write('LOD\0', 0, 'latin1')
  dir.writeUInt32LE(entries.length, 8)

  let offset = headerSize

  entries.forEach((entry, index) => {
    const pos = 92 + index * 32

    dir.write(entry.name, pos, 16, 'latin1')

    const raw = entry.raw ?? Buffer.from(entry.data)
    const payload = entry.compressed ? zlib.deflateSync(raw) : raw

    dir.writeUInt32LE(entry.offset ?? offset, pos + 16)
    dir.writeUInt32LE(entry.size ?? raw.length, pos + 20)
    dir.writeUInt32LE(entry.compressed ? payload.length : 0, pos + 28)
    buffers.push(entry.corrupt ?? payload)
    offset += (entry.corrupt ?? payload).length
  })

  return Buffer.concat([dir, ...buffers])
}

afterEach(() => {
  while (temporaryDirs.length) {
    nodeFs.rmSync(required(temporaryDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
  }
})

it('reads uncompressed and compressed LOD/PAC archives and rejects malformed entries', () => {
  const archive = readEraArchive(
    buildArchive([
      { name: 'plain.txt', data: 'hello' },
      { name: 'zip.txt', data: 'compressed-body', compressed: true },
    ]),
  )

  expect(archive.names).toEqual(['plain.txt', 'zip.txt'])
  expect(archive.extract('PLAIN.TXT').toString()).toBe('hello')
  expect(archive.extract('zip.txt').toString()).toBe('compressed-body')
  expect(() => archive.extract('missing.txt')).toThrow(BridgeError)

  expect(() => readEraArchive(Buffer.from('NOPE'))).toThrow(/LOD\/PAC/)

  const badDir = Buffer.alloc(92)

  badDir.write('LOD\0', 0, 'latin1')
  badDir.writeUInt32LE(5, 8)

  expect(() => readEraArchive(badDir)).toThrow(/directory exceeds/)
  expect(() =>
    readEraArchive(buildArchive([{ name: '../bad', data: 'a' }])),
  ).toThrow(/unsafe entry/)
  expect(() =>
    readEraArchive(buildArchive([{ name: 'a.txt', data: 'a', offset: 0 }])),
  ).toThrow(/Invalid bounds/)

  const badZip = readEraArchive(
    buildArchive([
      {
        name: 'bad.zip',
        data: 'hello',
        compressed: true,
        corrupt: Buffer.from('not-zlib-data'),
      },
    ]),
  )

  expect(() => badZip.extract('bad.zip')).toThrow(/Invalid compressed/)

  const wrongLen = readEraArchive(
    buildArchive([
      { name: 'len.txt', data: 'abc', size: 10, compressed: true },
    ]),
  )

  expect(() => wrongLen.extract('len.txt')).toThrow(/length differs/)
})

it('parses creature stats and rejects invalid rows', () => {
  const validRow = [
    'Pikeman',
    'Pikemen',
    0,
    0,
    0,
    0,
    0,
    0,
    60,
    80,
    80,
    14,
    0,
    10,
    4,
    4,
    5,
    1,
    3,
    0,
    0,
    10,
    20,
  ].join('\t')
  const invalidRow = [
    'Bad',
    'Bads',
    -1,
    0,
    0,
    0,
    0,
    0,
    60,
    80,
    80,
    14,
    0,
    10,
    4,
    4,
    5,
    3,
    1,
    0,
    0,
    20,
    10,
  ].join('\t')
  const rows = readCreatureTable(`header\n${validRow}\n${invalidRow}`)

  expect(rows).toHaveLength(2)
  expect(creatureStats(rows[0]).hitPoints).toBe(10)
  expect(() => creatureStats(null)).toThrow(/Missing ERA creature/)
  expect(() => creatureStats(rows[1])).toThrow(/Invalid creature statistic/)
  expect(() => readCreatureTable('only-header')).toThrow(/No creature/)

  const hugeRow = [
    'Big',
    'Bigs',
    '999999999999999999999999999',
    ...Array<number>(20).fill(0),
  ].join('\t')

  expect(() => readCreatureTable(hugeRow)).toThrow(/exact range/)
})

it('parses creature animations and computes source fingerprints', () => {
  const animCols = [
    10,
    1,
    1,
    0,
    1,
    2,
    3,
    4,
    5,
    6,
    1,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    0,
    2,
    'Archer',
  ].join('\t')
  const meleeCols = [10, 1, 1, ...Array<number>(21).fill(0)].join('\t')
  const anims = readCreatureAnimationTable(
    `\uFEFFh1\nh2\n${animCols}\n${meleeCols}\n`,
  )

  if (anims[0] === undefined || anims[1] === undefined) {
    throw new Error('Missing animation row')
  }

  if (anims[0].graphics.missile === undefined) {
    throw new Error('Missing missile animation')
  }

  expect(anims[0].graphics.missile.attackClimaxFrame).toBe(2)
  expect(anims[1].referenceName).toBe('')
  expect(() => readCreatureAnimationTable('h1\nh2\n')).toThrow(
    /No creature animation/,
  )
  expect(() => readCreatureAnimationTable('h1\nh2\n1\t2')).toThrow(/24 numeric/)
  expect(() =>
    readCreatureAnimationTable(
      `h1\nh2\n${[0, 0, 1, ...Array<number>(21).fill(0)].join('\t')}`,
    ),
  ).toThrow(/Invalid animation timing/)

  const dir = makeTempDir()
  const file = path.join(dir, 'sample.txt')

  nodeFs.writeFileSync(file, 'abc')

  expect(sourceFingerprint(file)).toHaveLength(64)
})
