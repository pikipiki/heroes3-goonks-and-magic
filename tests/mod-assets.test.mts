import test from 'node:test'
import assert from 'node:assert/strict'
import filesystem from 'node:fs'
import system from 'node:os'
import path from 'node:path'
import { copyModAssets } from '../scripts/mod-assets.mjs'

test('mod packaging accepts data files and excludes upstream backup files', () => {
  const directory = filesystem.mkdtempSync(
    path.join(system.tmpdir(), 'goonk-mod-assets-'),
  )
  try {
    const source = path.join(directory, 'sources')
    const destination = path.join(directory, 'packed')
    filesystem.mkdirSync(source)
    filesystem.writeFileSync(path.join(source, 'mod.json'), '{}')
    filesystem.writeFileSync(path.join(source, 'upstream.bak'), 'backup')
    copyModAssets(source, destination)
    assert.deepEqual(filesystem.readdirSync(destination), ['mod.json'])

    filesystem.writeFileSync(path.join(source, 'tool.exe'), '')
    assert.throws(
      () => copyModAssets(source, destination),
      /Unsupported mod asset/,
    )
    filesystem.unlinkSync(path.join(source, 'tool.exe'))
    filesystem.symlinkSync(
      path.join(source, 'mod.json'),
      path.join(source, 'linked.json'),
    )
    assert.throws(
      () => copyModAssets(source, destination),
      /Unsupported mod entry/,
    )
  } finally {
    filesystem.rmSync(directory, { recursive: true, force: true })
  }
})
