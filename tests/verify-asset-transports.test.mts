import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import crypto from 'node:crypto'
import { verifyAssetTransports } from '../scripts/verify-asset-transports.mjs'
import type { TestContext } from 'node:test'

interface TransportChunk {
  offset: number
  size: number
  hash: string
  url: string
  packOffset: number
  packSize: number
}

interface Entry {
  path: string
  size: number
  hash: string
  chunks: TransportChunk[]
  url?: string
}

const hash = (b: Buffer): string =>
  crypto.createHash('sha256').update(b).digest('hex')
function fixture(t: TestContext): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-transport-'))
  t.after(() => fs.rmSync(root, { recursive: true, force: true }))
  fs.writeFileSync(path.join(root, 'pack.bin'), Buffer.from('abcdef'))
  return root
}
const entry = (name: string, bytes: Buffer, offset: number): Entry => ({
  path: name,
  size: bytes.length,
  hash: hash(bytes),
  chunks: [
    {
      offset: 0,
      size: bytes.length,
      hash: hash(bytes),
      url: './pack.bin',
      packOffset: offset,
      packSize: 6,
    },
  ],
})
test('verifies packed aliases and complete native contents with one shared source', (t: TestContext) => {
  const root = fixture(t),
    files = [
      entry('Mods/a/x.def', Buffer.from('abc'), 0),
      entry('Mods/b/x.def', Buffer.from('abc'), 0),
      entry('Mods/c/y.def', Buffer.from('def'), 3),
    ]
  assert.deepEqual(verifyAssetTransports(root, files), {
    files: 3,
    logicalBytes: 9,
    transportURLs: 1,
    transportBytes: 6,
  })
})
test('rejects corrupted bytes, wrong slices, and invalid complete-file hashes', (t: TestContext) => {
  const root = fixture(t),
    file = entry('Mods/a/x.def', Buffer.from('abc'), 0)
  assert.throws(
    () =>
      verifyAssetTransports(root, [
        { ...file, hash: hash(Buffer.from('xyz')) },
      ]),
    /Native file changed/,
  )
  assert.throws(
    () =>
      verifyAssetTransports(root, [
        { ...file, chunks: [{ ...file.chunks[0], packOffset: 2 }] },
      ]),
    /Native chunk changed/,
  )
  fs.writeFileSync(path.join(root, 'pack.bin'), 'broken')
  assert.throws(
    () => verifyAssetTransports(root, [file]),
    /Native chunk changed/,
  )
})
test('rejects missing or non-contiguous ranges and paths outside the site', (t: TestContext) => {
  const root = fixture(t),
    file = entry('Mods/a/x.def', Buffer.from('abc'), 0)
  assert.throws(
    () =>
      verifyAssetTransports(root, [
        { ...file, chunks: [{ ...file.chunks[0], offset: 1 }] },
      ]),
    /Non-contiguous/,
  )
  assert.throws(
    () =>
      verifyAssetTransports(root, [
        { ...file, chunks: [{ ...file.chunks[0], packOffset: 5 }] },
      ]),
    /Invalid transport offset/,
  )
  assert.throws(
    () =>
      verifyAssetTransports(root, [
        { ...file, chunks: [{ ...file.chunks[0], url: '../outside' }] },
      ]),
    /escapes/,
  )
})

test('browser image aliases are verified independently of the native pack', (t: TestContext) => {
  const root = fixture(t),
    file = {
      ...entry('Mods/a/picture.png', Buffer.from('abc'), 0),
      url: './picture.png',
    }
  fs.writeFileSync(path.join(root, 'picture.png'), 'xyz')
  assert.throws(
    () => verifyAssetTransports(root, [file]),
    /Direct asset changed/,
  )
  fs.writeFileSync(path.join(root, 'picture.png'), 'abc')
  assert.equal(verifyAssetTransports(root, [file]).files, 1)
  const other = {
    ...entry('Mods/b/picture.png', Buffer.from('def'), 3),
    url: './picture.png',
  }
  assert.throws(
    () => verifyAssetTransports(root, [file, other]),
    /Conflicting direct asset alias/,
  )
})
