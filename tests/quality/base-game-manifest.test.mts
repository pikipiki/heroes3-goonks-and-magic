import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { readBaseGame } from '../../scripts/base-game.mjs'

let folder: string

beforeEach(() => {
  folder = mkdtempSync(path.join(tmpdir(), 'goonk-base-manifest-'))
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const read: (manifest: unknown) => ReturnType<typeof readBaseGame> = (
  manifest,
) => {
  writeFileSync(path.join(folder, 'manifest.json'), JSON.stringify(manifest))

  return readBaseGame(folder)
}

it.each([null, 7, [], {}, { files: {} }])(
  'refuses the unreadable list %j',
  (manifest) => {
    expect(() => read(manifest)).toThrow(
      'Liste des données intégrées illisible',
    )
  },
)

it('refuses a file without a list of chunks', () => {
  const file = { path: 'Data/a.bin', size: 0 }

  expect(() => read({ files: [file] })).toThrow('Morceau incorrect')
  expect(read({ files: [{ ...file, chunks: [] }] }).files).toHaveLength(1)
})
