import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, test, vi } from 'vitest'

const ROOT = fileURLToPath(new URL('../..', import.meta.url))
const RELAY = join(ROOT, '../heroes-goonk-relay')
const LAUNCH = process.argv
const FILE = 'source.js'
const SUMMARY = { lines: { total: 1 } }
const REPORT = { total: SUMMARY, [join(RELAY, FILE)]: SUMMARY }

function prepare(report: unknown, inventory = FILE): void {
  const writeFileSync = vi.fn()
  const rmSync = vi.fn()
  const mkdirSync = vi.fn()
  const mkdtempSync = vi.fn().mockReturnValue('raw')
  const readFileSync = vi.fn().mockReturnValue(JSON.stringify(report))
  const execFileSync = vi.fn().mockReturnValue(inventory)

  vi.doMock('node:child_process', () => ({ execFileSync }))
  vi.doMock('node:fs', () => ({
    writeFileSync,
    rmSync,
    mkdirSync,
    mkdtempSync,
    readFileSync,
  }))
}

afterEach(() => {
  process.argv = LAUNCH
  vi.doUnmock('node:child_process')
  vi.doUnmock('node:fs')
  vi.resetModules()
})

test.each([
  [null, 'Invalid coverage report'],
  [false, 'Invalid coverage report'],
  [{}, 'Missing coverage total'],
  [{ total: null }, 'Invalid coverage total'],
  [{ total: false }, 'Invalid coverage total'],
  [{ total: {} }, 'Missing coverage lines'],
  [{ total: { lines: null } }, 'Invalid coverage lines'],
  [{ total: { lines: false } }, 'Invalid coverage lines'],
  [{ total: { lines: {} } }, 'Missing coverage line total'],
  [{ total: SUMMARY }, 'Fichiers absents : source.js'],
  [{ ...REPORT, extra: SUMMARY }, 'Fichiers absents'],
  [{ ...REPORT, total: { lines: { total: 0 } } }, 'Fichiers absents'],
])('rejects inconsistent coverage %j', async (report, message) => {
  prepare(report)
  process.argv = [...LAUNCH.slice(0, 2), 'relay']

  await expect(import('./baseline.mts')).rejects.toThrow(String(message))
})

test('filters nested relay files and test suites before recording provenance', async () => {
  prepare(REPORT, [FILE, 'nested/source.js', 'source.test.js', ''].join('\0'))
  process.argv = [...LAUNCH.slice(0, 2), 'relay', RELAY]

  await import('./baseline.mts')

  const files = await import('node:fs')

  expect(files.writeFileSync).toHaveBeenCalledWith(
    join(ROOT, 'tests/quality/coverage-baseline/relay/inventory.json'),
    expect.stringContaining(process.version),
  )
  expect(files.rmSync).toHaveBeenLastCalledWith('raw', {
    recursive: true,
    force: true,
  })
})

test('records frontend, scripts and engine bridge by default', async () => {
  prepare({ total: SUMMARY, [join(ROOT, FILE)]: SUMMARY })
  process.argv = LAUNCH.slice(0, 2)

  await import('./baseline.mts')

  const files = await import('node:fs')

  expect(files.writeFileSync).toHaveBeenCalledTimes(3)
})

test('rejects a scope with no JavaScript', async () => {
  prepare(REPORT, 'readme.md')
  process.argv = [...LAUNCH.slice(0, 2), 'game']

  await expect(import('./baseline.mts')).rejects.toThrow('Inventaire vide')
})

test('rejects unrecognised targets before launching child processes', async () => {
  prepare(REPORT)
  process.argv = [...LAUNCH.slice(0, 2), 'other']

  await expect(import('./baseline.mts')).rejects.toThrow('Choisir le périmètre')
})
