import { test } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  packBaseGame,
  unpackBaseGame,
  visitBaseGame,
  readBaseGame,
} from '../scripts/base-game.mjs'

test('Bundled files round-trip from separate verified chunks, preserving paths and sizes', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-base-'))

  try {
    const source = root + '/source',
      packed = root + '/packed',
      out = root + '/out'

    fs.mkdirSync(source + '/Data', { recursive: true })
    fs.mkdirSync(source + '/Maps')
    fs.writeFileSync(source + '/Data/H3bitmap.lod', 'abcdefghi')
    fs.writeFileSync(source + '/Data/H3sprite.lod', 'sprite-data')
    fs.writeFileSync(source + '/Maps/000-Goonk.vmap', 'skip-current-map')
    fs.mkdirSync(source + '/Saves')
    fs.writeFileSync(source + '/Saves/private.vsgm1', 'never-pack')

    const result = packBaseGame(source, packed, { chunkSize: 4 })

    assert.equal(result.files.length, 2)
    assert(result.files.every((f) => f.chunks.every((c) => c.size <= 4)))
    visitBaseGame(packed, () => {})
    unpackBaseGame(packed, out)

    for (const file of result.files)
      assert.deepEqual(
        fs.readFileSync(out + '/' + file.path),
        fs.readFileSync(source + '/' + file.path),
      )

    if (result.files[0] === undefined) {
      throw new Error('Missing packed file')
    }

    const chunk = result.files[0].chunks[0]

    if (chunk === undefined) {
      throw new Error('Missing packed chunk')
    }

    fs.writeFileSync(packed + '/chunks/' + chunk.hash + '.bin', 'xxxx')
    assert.throws(() => visitBaseGame(packed, () => {}), /altéré/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
test('Malformed bundled paths cannot write outside the data root', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'goonk-manifest-'))

  try {
    fs.writeFileSync(
      root + '/manifest.json',
      JSON.stringify({
        files: [{ path: 'Data/../../private', size: 0, chunks: [] }],
      }),
    )
    assert.throws(() => readBaseGame(root), /Chemin/)
  } finally {
    fs.rmSync(root, { recursive: true, force: true })
  }
})
