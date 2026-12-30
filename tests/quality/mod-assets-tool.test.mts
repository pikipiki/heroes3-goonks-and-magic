import { required } from '../../src/browser/required-value.mts'
import filesystem from 'node:fs'
import system from 'node:os'
import path from 'node:path'
import { afterEach, expect, it } from 'vitest'
import { copyModAssets, listModAssets } from '../../scripts/mod-assets.mjs'

const temporaryDirs: Array<string> = []

function fixture(): { root: string; source: string; destination: string } {
  const root = filesystem.mkdtempSync(path.join(system.tmpdir(), 'mod-assets-'))

  temporaryDirs.push(root)

  const source = path.join(root, 'source')
  const destination = path.join(root, 'destination')

  filesystem.mkdirSync(source)

  return { root, source, destination }
}

afterEach((): void => {
  while (temporaryDirs.length)
    filesystem.rmSync(required(temporaryDirs.pop(), 'temporary directory'), {
      recursive: true,
      force: true,
    })
})

it('copies only supported files and keeps nested paths with unrelated existing files intact', (): void => {
  const { source, destination } = fixture()
  const nested = path.join(source, 'nested')

  filesystem.mkdirSync(nested)
  filesystem.mkdirSync(path.join(source, '.private'))
  filesystem.writeFileSync(
    path.join(source, '.private', 'forbidden.exe'),
    'hidden',
  )
  filesystem.writeFileSync(path.join(source, '.secret'), 'hidden')
  filesystem.writeFileSync(path.join(source, 'ignored.bak'), 'backup')
  filesystem.writeFileSync(path.join(source, 'alpha.json'), '{}')
  filesystem.writeFileSync(path.join(nested, 'beta.TXT'), 'beta')
  filesystem.writeFileSync(path.join(nested, 'gamma.md'), 'gamma')
  filesystem.mkdirSync(destination)
  filesystem.writeFileSync(path.join(destination, 'unrelated.txt'), 'preserve')

  const filenames = listModAssets(source)
    .map((filename) => path.relative(source, filename))
    .sort()

  expect(filenames).toEqual([
    'alpha.json',
    path.join('nested', 'beta.TXT'),
    path.join('nested', 'gamma.md'),
  ])

  copyModAssets(source, destination)

  expect(filesystem.readdirSync(destination).sort()).toEqual([
    'alpha.json',
    'nested',
    'unrelated.txt',
  ])
  expect(
    filesystem.readFileSync(
      path.join(destination, 'nested', 'beta.TXT'),
      'utf8',
    ),
  ).toBe('beta')
  expect(
    filesystem.readFileSync(
      path.join(destination, 'nested', 'gamma.md'),
      'utf8',
    ),
  ).toBe('gamma')
  expect(
    filesystem.readFileSync(path.join(destination, 'unrelated.txt'), 'utf8'),
  ).toBe('preserve')

  filesystem.writeFileSync(path.join(source, 'alpha.json'), '{"updated":true}')
  copyModAssets(source, destination)

  expect(
    filesystem.readFileSync(path.join(destination, 'alpha.json'), 'utf8'),
  ).toBe('{"updated":true}')
})

it('refuses non-directory sources and unsupported source entries', (): void => {
  const { root, source } = fixture()
  const ordinary = path.join(root, 'file.txt')

  filesystem.writeFileSync(ordinary, 'fixture')

  expect(() => listModAssets(ordinary)).toThrow(/Invalid mod source/)

  const invalid = path.join(source, 'not-an-asset.exe')

  filesystem.writeFileSync(invalid, '')

  expect(() => listModAssets(source)).toThrow(/Unsupported mod asset/)

  filesystem.rmSync(invalid)
  filesystem.symlinkSync(ordinary, path.join(source, 'link.txt'))

  expect(() => listModAssets(source)).toThrow(/Unsupported mod entry/)
})

it('refuses destination paths blocked by files and refuses symlink overwrite', (): void => {
  const { source, destination } = fixture()

  filesystem.writeFileSync(path.join(source, 'valid.txt'), 'fixture')
  filesystem.writeFileSync(destination, 'blocked')

  expect(() => copyModAssets(source, destination)).toThrow(
    /Invalid mod destination/,
  )
  expect(filesystem.readFileSync(destination, 'utf8')).toBe('blocked')

  filesystem.rmSync(destination)
  filesystem.mkdirSync(destination)

  const sentinel = path.join(destination, 'sentinel.txt')

  filesystem.writeFileSync(sentinel, 'unchanged')
  filesystem.symlinkSync(sentinel, path.join(destination, 'valid.txt'))

  expect(() => copyModAssets(source, destination)).toThrow(
    /Linked mod destination/,
  )
  expect(filesystem.readFileSync(sentinel, 'utf8')).toBe('unchanged')
})

it('creates an absent destination root for a valid file', (): void => {
  const { source, destination } = fixture()

  filesystem.writeFileSync(path.join(source, 'valid.txt'), 'fixture')
  copyModAssets(source, destination)

  expect(
    filesystem.readFileSync(path.join(destination, 'valid.txt'), 'utf8'),
  ).toBe('fixture')
})
