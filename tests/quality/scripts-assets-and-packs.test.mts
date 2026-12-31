import crypto from 'node:crypto'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'
import {
  deduplicateAssetURLs,
  packSmallAssets,
} from '../../scripts/asset-packs.mjs'
import { describeFile, makeManifest } from '../../scripts/assets.mjs'
import {
  packBaseGame,
  readBaseGame,
  unpackBaseGame,
  visitBaseGame,
} from '../../scripts/base-game.mjs'

import { required } from '../../src/browser/required-value.mts'
import { requireFixture } from './node-fixture.mts'

import type { PackingBatch } from './scripts-assets-and-packs.test.types.mts'

const temporaryDirs: string[] = []

function makeTempDir(): string {
  const dir = nodeFs.mkdtempSync(
    path.join(nodeOs.tmpdir(), 'goonk-assets-test-'),
  )

  temporaryDirs.push(dir)

  return dir
}

function sha256(bytes: Buffer): string {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

afterEach(() => {
  while (temporaryDirs.length) {
    nodeFs.rmSync(required(temporaryDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
  }
})

it('describes files with caching and builds asset manifests', () => {
  const dir = makeTempDir()

  nodeFs.mkdirSync(path.join(dir, 'Data'), { recursive: true })
  nodeFs.mkdirSync(path.join(dir, 'Maps', 'sub'), { recursive: true })
  nodeFs.mkdirSync(path.join(dir, 'Mods'), { recursive: true })
  nodeFs.writeFileSync(path.join(dir, 'Data', '.hidden'), 'skip')
  nodeFs.writeFileSync(path.join(dir, 'Data', 'a.bin'), 'alpha')
  nodeFs.writeFileSync(path.join(dir, 'Maps', 'sub', 'map 1.vmap'), 'beta')
  nodeFs.writeFileSync(path.join(dir, 'Mods', 'm.json'), '{}')
  nodeFs.symlinkSync(
    path.join(dir, 'Data', 'a.bin'),
    path.join(dir, 'Mods', 'link.json'),
  )

  const fileA = path.join(dir, 'Data', 'a.bin')
  const firstMeta = describeFile(fileA)
  const secondMeta = describeFile(fileA)

  expect(secondMeta).toBe(firstMeta)
  expect(firstMeta.size).toBe(5)

  const fullManifest = makeManifest(dir)

  expect(fullManifest.files.map((item) => item.path)).toEqual([
    'Data/a.bin',
    'Maps/sub/map 1.vmap',
    'Mods/m.json',
  ])

  const mapFile = required(fullManifest.files[1], 'map file')

  expect(mapFile.url).toContain('map%201.vmap')

  const modOnly = makeManifest(dir, { includeBase: false })

  expect(modOnly.files.map((item) => item.path)).toEqual([
    'Maps/sub/map 1.vmap',
    'Mods/m.json',
  ])
})

it('deduplicates identical asset URLs and packs small mod assets into shared batches', () => {
  const bodyA = Buffer.from('same-bytes')
  const bodyB = Buffer.from('other-bytes')
  const hashA = sha256(bodyA)
  const hashB = sha256(bodyB)
  const files: PackingBatch = [
    { path: 'Mods/no-hash.txt', size: 1, url: '/u0', chunks: [{}] },
    {
      path: 'Mods/a1.json',
      size: bodyA.length,
      hash: hashA,
      url: '/u1',
      chunks: [{ offset: 0, size: bodyA.length, hash: hashA }],
    },
    {
      path: 'Mods/a2.json',
      size: bodyA.length,
      hash: hashA,
      url: '/u2',
      chunks: [{ offset: 0, size: bodyA.length, hash: hashA }],
    },
    {
      path: 'Mods/b.json',
      size: bodyB.length,
      hash: hashB,
      url: '/u3',
      chunks: [{ offset: 0, size: bodyB.length, hash: hashB }],
    },
    {
      path: 'Mods/empty.json',
      size: 0,
      hash: sha256(Buffer.alloc(0)),
      url: '/u4',
      chunks: [],
    },
    {
      path: 'Data/ignored.bin',
      size: bodyB.length,
      hash: hashB,
      url: '/u5',
      chunks: [{ offset: 0, size: bodyB.length, hash: hashB }],
    },
  ]

  const deduped = deduplicateAssetURLs(files)

  expect(deduped).toEqual({ filesShared: 1, bytesShared: bodyA.length })
  expect(files[2].url).toBe('/u1')

  const written = new Map<string, Buffer>()
  const packCount = packSmallAssets(
    files,
    (file) => (file.hash === hashA ? bodyA : bodyB),
    (url, bytes) => written.set(url, bytes),
    { limit: 32, maxSize: 22 },
  )

  expect(packCount).toBe(2)
  expect(files[1].chunks[0].packOffset).toBe(1)
  expect(files[2].chunks[0].packOffset).toBe(1)
  expect(written.size).toBe(2)

  expect(
    packSmallAssets(
      [
        {
          path: 'Mods/unhashed.bin',
          size: 4,
          chunks: [{ offset: 0, size: 4 }],
        },
      ],
      () => Buffer.from('1234'),
      () => {},
    ),
  ).toBe(1)
  expect(
    packSmallAssets(
      [],
      () => Buffer.alloc(0),
      () => {},
    ),
  ).toBe(0)
})

it('packs, reads, visits and unpacks base game chunks while detecting corruption', () => {
  const dir = makeTempDir()
  const source = path.join(dir, 'source')
  const packed = path.join(dir, 'packed')
  const unpacked = path.join(dir, 'unpacked')

  nodeFs.mkdirSync(path.join(source, 'Data'), { recursive: true })
  nodeFs.mkdirSync(path.join(source, 'Maps', 'extra'), { recursive: true })
  nodeFs.writeFileSync(path.join(source, 'Data', '.ignore'), 'x')
  nodeFs.writeFileSync(path.join(source, 'Data', 'H3bitmap.lod'), 'BITMAP-DATA')
  nodeFs.writeFileSync(path.join(source, 'Data', 'H3sprite.lod'), 'SPRITE-DATA')
  nodeFs.writeFileSync(
    path.join(source, 'Maps', '000-Goonk.vmap'),
    'skip-goonk',
  )
  nodeFs.writeFileSync(path.join(source, 'Maps', 'extra', 'm.h3m'), 'MAP')
  nodeFs.mkdirSync(path.join(packed, 'chunks'), { recursive: true })
  nodeFs.writeFileSync(path.join(packed, 'chunks', 'stale.bin'), 'old')
  nodeFs.writeFileSync(path.join(packed, 'chunks', 'keep.txt'), 'keep')

  const manifest = packBaseGame(source, packed, { chunkSize: 6 })

  expect(manifest.files.map((item) => item.path)).toEqual([
    'Data/H3bitmap.lod',
    'Data/H3sprite.lod',
    'Maps/extra/m.h3m',
  ])
  expect(nodeFs.existsSync(path.join(packed, 'chunks', 'stale.bin'))).toBe(
    false,
  )

  const seenChunks: [string, number][] = []

  visitBaseGame(packed, (file, chunk) =>
    seenChunks.push([file.path, chunk.size]),
  )

  expect(seenChunks.length).toBeGreaterThan(3)

  unpackBaseGame(packed, unpacked)
  unpackBaseGame(packed, unpacked)

  expect(
    nodeFs.readFileSync(path.join(unpacked, 'Data', 'H3bitmap.lod'), 'utf8'),
  ).toBe('BITMAP-DATA')
})

it('detects missing base files, invalid manifests and corrupted chunks', () => {
  const dir = makeTempDir()
  const source = path.join(dir, 'source')
  const packed = path.join(dir, 'packed')
  const unpacked = path.join(dir, 'unpacked')

  nodeFs.mkdirSync(path.join(source, 'Data'), { recursive: true })
  nodeFs.writeFileSync(path.join(source, 'Data', 'H3bitmap.lod'), 'BITMAP-DATA')
  nodeFs.writeFileSync(path.join(source, 'Data', 'H3sprite.lod'), 'SPRITE-DATA')

  const manifest = packBaseGame(source, packed, { chunkSize: 6 })

  const brokenSource = path.join(dir, 'missing')

  nodeFs.mkdirSync(path.join(brokenSource, 'Data'), { recursive: true })

  expect(() => packBaseGame(brokenSource, path.join(dir, 'out'))).toThrow(
    /Données Heroes III manquantes/,
  )

  const badManifestDir = path.join(dir, 'bad-manifest')

  nodeFs.mkdirSync(path.join(badManifestDir, 'chunks'), { recursive: true })
  nodeFs.writeFileSync(
    path.join(badManifestDir, 'manifest.json'),
    JSON.stringify({ files: [{ path: '../evil', size: 1, chunks: [] }] }),
  )

  expect(() => readBaseGame(badManifestDir)).toThrow(/Chemin ou taille/)

  nodeFs.writeFileSync(
    path.join(badManifestDir, 'manifest.json'),
    JSON.stringify({
      files: [
        {
          path: 'Data/a',
          size: 4,
          chunks: [{ offset: 1, size: 4, hash: 'a'.repeat(64) }],
        },
      ],
    }),
  )

  expect(() => readBaseGame(badManifestDir)).toThrow(/Morceau incorrect/)

  nodeFs.writeFileSync(
    path.join(badManifestDir, 'manifest.json'),
    JSON.stringify({
      files: [
        {
          path: 'Data/a',
          size: 10,
          chunks: [{ offset: 0, size: 4, hash: 'a'.repeat(64) }],
        },
      ],
    }),
  )

  expect(() => readBaseGame(badManifestDir)).toThrow(/incomplètes/)

  if (
    manifest.files[0] === undefined ||
    manifest.files[0].chunks[0] === undefined
  ) {
    throw new Error('Missing first chunk')
  }

  const chunkHash = manifest.files[0].chunks[0].hash
  const originalChunk = nodeFs.readFileSync(
    path.join(packed, 'chunks', `${chunkHash}.bin`),
  )

  nodeFs.writeFileSync(
    path.join(packed, 'chunks', `${chunkHash}.bin`),
    'CORRUPT',
  )

  expect(() => visitBaseGame(packed, () => {})).toThrow(/Morceau altéré/)

  nodeFs.rmSync(unpacked, { recursive: true, force: true })

  expect(() => unpackBaseGame(packed, unpacked)).toThrow(/Morceau altéré/)

  nodeFs.writeFileSync(
    path.join(packed, 'chunks', `${chunkHash}.bin`),
    originalChunk,
  )

  const tampered = requireFixture(
    JSON.parse(nodeFs.readFileSync(path.join(packed, 'manifest.json'), 'utf8')),
    'packedManifest',
  )

  tampered.files[0].hash = '0'.repeat(64)
  nodeFs.writeFileSync(
    path.join(packed, 'manifest.json'),
    JSON.stringify(tampered),
  )

  expect(() => visitBaseGame(packed, () => {})).toThrow(/Fichier altéré/)
  expect(() => unpackBaseGame(packed, unpacked)).toThrow(/Fichier altéré/)
})
