import filesystem from 'node:fs'
import system from 'node:os'
import path from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { required } from '../../src/browser/required-value.mts'

const repository = path.resolve(import.meta.dirname, '../..')
const preparer = 'scripts/prepare-web.mts'
const originalCwd = process.cwd()
const archive = required(
  required(
    required(
      /const archive\s*=\s*'(?<name>[^']+)'/u.exec(
        filesystem.readFileSync(path.join(repository, preparer), 'utf8'),
      ),
      'archive declaration',
    ).groups,
    'archive groups',
  ).name,
  'archive name',
)

const verify = () => import('../../scripts/verify-web-inputs.mts')

let folder: string

beforeEach(() => {
  folder = filesystem.mkdtempSync(path.join(system.tmpdir(), 'web-inputs-'))
  process.chdir(folder)

  for (const name of ['scripts', 'outputs', 'mod']) filesystem.mkdirSync(name)

  for (const name of [preparer, archive])
    filesystem.copyFileSync(path.join(repository, name), name)

  vi.resetModules()
})

afterEach(() => {
  process.chdir(originalCwd)
  filesystem.rmSync(folder, { recursive: true, force: true })
})

it('accepts the approved engine archive selected for the site', async () => {
  await expect(verify()).resolves.toBeDefined()
})

it('refuses a site prepared from another archive', async () => {
  filesystem.writeFileSync(preparer, "const archive='outputs/other.tar.gz'")

  await expect(verify()).rejects.toThrow('Review the engine archive')

  vi.resetModules()

  filesystem.writeFileSync(
    preparer,
    [
      `const archive = '${archive}'`,
      "const archive = 'outputs/other.tar.gz'",
    ].join('\n'),
  )

  await expect(verify()).rejects.toThrow('Review the engine archive')

  vi.resetModules()

  filesystem.writeFileSync(preparer, 'const archive = undefined')

  await expect(verify()).rejects.toThrow('Review the engine archive')
})

it('refuses an archive that is not a regular file', async () => {
  filesystem.rmSync(archive)
  filesystem.symlinkSync(path.join(repository, archive), archive)

  await expect(verify()).rejects.toThrow('Invalid engine archive')
})

it('refuses an archive whose content changed', async () => {
  filesystem.appendFileSync(archive, 'changed')

  await expect(verify()).rejects.toThrow('Engine archive SHA-256 mismatch')
})
