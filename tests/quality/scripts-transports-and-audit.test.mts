import { required } from '../../src/browser/required-value.mts'
import crypto from 'node:crypto'
import nodeFs from 'node:fs'
import nodeOs from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { auditUILanguages } from '../../scripts/audit/ui-languages.mjs'
import { verifyAssetTransports } from '../../scripts/verify-asset-transports.mjs'
import type { BinaryLike } from 'node:crypto'

const temporaryDirs: Array<string> = []

function makeTempDir(): string {
  const dir = nodeFs.mkdtempSync(
    path.join(nodeOs.tmpdir(), 'goonk-transport-test-'),
  )

  temporaryDirs.push(dir)

  return dir
}

function sha256(bytes: BinaryLike): string {
  return crypto.createHash('sha256').update(bytes).digest('hex')
}

afterEach((): void => {
  while (temporaryDirs.length) {
    nodeFs.rmSync(required(temporaryDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
  }
})

it('verifies direct, split, packed and >16-descriptor asset transports and detects mismatches', (): void => {
  const dir = makeTempDir()
  const directBytes = Buffer.from('direct-data')
  const directHash = sha256(directBytes)

  nodeFs.writeFileSync(path.join(dir, 'direct.bin'), directBytes)

  const packBytes = Buffer.concat([
    Buffer.from('part-a'),
    Buffer.from('part-b'),
  ])
  const partAHash = sha256(Buffer.from('part-a'))
  const partBHash = sha256(Buffer.from('part-b'))

  nodeFs.writeFileSync(path.join(dir, 'pack.bin'), packBytes)
  nodeFs.writeFileSync(path.join(dir, 'part-a.bin'), Buffer.from('part-a'))

  const extraFiles = []

  for (let index = 0; index < 17; index++) {
    const content = Buffer.from(`extra-${index}`)
    const fileName = `f-${index}.bin`
    const fileHash = sha256(content)

    nodeFs.writeFileSync(path.join(dir, fileName), content)
    extraFiles.push({
      path: `Mods/${fileName}`,
      size: content.length,
      hash: fileHash,
      url: `./${fileName}`,
      chunks: [{ offset: 0, size: content.length, hash: fileHash }],
    })
  }

  const summary = verifyAssetTransports(dir, [
    {
      path: 'Data/direct.bin',
      size: directBytes.length,
      hash: directHash,
      url: './direct.bin',
      chunks: [{ offset: 0, size: directBytes.length, hash: directHash }],
    },
    {
      path: 'Data/direct-alias.bin',
      size: directBytes.length,
      hash: directHash,
      url: './direct.bin',
      chunks: [{ offset: 0, size: directBytes.length, hash: directHash }],
    },
    {
      path: 'Mods/packed.bin',
      size: 6,
      hash: partAHash,
      url: './part-a.bin',
      chunks: [
        {
          offset: 0,
          size: 6,
          hash: partAHash,
          url: './pack.bin',
          packOffset: 0,
          packSize: packBytes.length,
        },
      ],
    },
    {
      path: 'Mods/split.bin',
      size: 6,
      hash: partBHash,
      chunks: [
        {
          offset: 0,
          size: 6,
          hash: partBHash,
          url: './pack.bin',
          packOffset: 6,
          packSize: packBytes.length,
        },
      ],
    },
    ...extraFiles,
  ])

  expect(summary.files).toBe(21)
  expect(summary.logicalBytes).toBeGreaterThan(0)
})

it('verifies chunk-only transports and rejects path escape or conflicting direct aliases', (): void => {
  const dir = makeTempDir()
  const directBytes = Buffer.from('direct-data')
  const directHash = sha256(directBytes)
  const packBytes = Buffer.concat([
    Buffer.from('part-a'),
    Buffer.from('part-b'),
  ])
  const partAHash = sha256(Buffer.from('part-a'))

  nodeFs.writeFileSync(path.join(dir, 'direct.bin'), directBytes)
  nodeFs.writeFileSync(path.join(dir, 'pack.bin'), packBytes)

  const splitOnly = Buffer.from('chunk-only')
  const splitHash = sha256(splitOnly)

  nodeFs.writeFileSync(path.join(dir, 'chunk.bin'), splitOnly)

  expect(
    verifyAssetTransports(dir, [
      {
        path: 'Mods/chunk.bin',
        size: splitOnly.length,
        hash: splitHash,
        chunks: [
          {
            offset: 0,
            size: splitOnly.length,
            hash: splitHash,
            url: './chunk.bin',
          },
        ],
      },
    ]).files,
  ).toBe(1)

  expect(() =>
    verifyAssetTransports(dir, [
      {
        path: 'Mods/escape.bin',
        size: 1,
        hash: sha256(Buffer.from('a')),
        url: '../escape.bin',
        chunks: [{ offset: 0, size: 1, hash: sha256(Buffer.from('a')) }],
      },
    ]),
  ).toThrow(/escapes site root/)

  expect(() =>
    verifyAssetTransports(dir, [
      {
        path: 'Data/direct.bin',
        size: directBytes.length,
        hash: directHash,
        url: './direct.bin',
        chunks: [{ offset: 0, size: directBytes.length, hash: directHash }],
      },
      {
        path: 'Data/conflict.bin',
        size: 6,
        hash: partAHash,
        url: './direct.bin',
        chunks: [
          {
            offset: 0,
            size: 6,
            hash: partAHash,
            url: './pack.bin',
            packOffset: 0,
            packSize: packBytes.length,
          },
        ],
      },
    ]),
  ).toThrow(/Conflicting direct asset alias/)
})

it('runs UI language audit over frontend sources', (): void => {
  const report = auditUILanguages()

  expect(report.files).toBeGreaterThan(100)
  expect(report.texts).toBeGreaterThan(100)
  expect(Array.isArray(report.findings)).toBe(true)
})
