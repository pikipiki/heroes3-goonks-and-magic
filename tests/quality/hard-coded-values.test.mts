import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const checkout = vi.hoisted<{ repository: string; files: string[] }>(() => ({
  repository: '',
  files: [],
}))

vi.mock('./git-quality.mjs', () => ({
  get repository() {
    return checkout.repository
  },
  git: () => checkout.files.join('\0'),
}))

const { countHardCodedValues, reportHardCodedValues, valueBaseline } =
  await import('./hard-coded-values.mts')

const source = 'src/browser/battle.mts'
const declaration = 'src/browser/battle.d.mts'

const writeReference: (counts: Readonly<Record<string, number>>) => void = (
  counts,
) => writeFileSync(checkout.repository + valueBaseline, JSON.stringify(counts))

beforeEach(() => {
  checkout.repository = mkdtempSync(join(tmpdir(), 'hard-coded-')) + '/'
  checkout.files = [source, declaration, 'src/ui/theme.mjs']

  for (const directory of ['tests/quality', 'src/browser', 'src/ui'])
    mkdirSync(checkout.repository + directory, { recursive: true })

  for (const file of checkout.files)
    writeFileSync(checkout.repository + file, 'let wave = 42\n')

  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(checkout.repository, { recursive: true, force: true })
})

it.each([
  ['const inspectOrder = 42', 0],
  ['export const sizes = { hall: [143, 100], fort: -374 }', 0],
  ['const inspect = () => command(42)', 1],
  ['function inspect() { const order = 42; return order }', 1],
  ['const inspect = function () { return 42 }', 1],
  ['let order = 42', 1],
  ['const half = (size: number) => size / 2 - 1 + 0', 0],
  ['const pick = (rank: 3 | 4) => rank', 0],
  ["const load = () => fetch('https://example.test/map')", 1],
  ['const load = (id: string) => fetch(`https://example.test/${id}`)', 1],
  ["const relay = 'https://example.test'", 0],
  ['const icon = () => `<svg xmlns="http://www.w3.org/2000/svg">`', 0],
  ['/* eslint-disable */ const inspect = () => command(42)', 1],
])('counts the hard-coded values in %s', (code, count) => {
  expect(countHardCodedValues(code, source)).toBe(count)
})

it('refuses a source it cannot read', () => {
  expect(() => countHardCodedValues('const =', source)).toThrow(source)
})

it('blocks a new value in typed sources and lowers the reference', () => {
  writeReference({})

  expect(reportHardCodedValues([], undefined)).toBe(1)
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    `${source}: 1 hard-coded values, 0 allowed`,
  )

  writeReference({ [source]: 3 })

  expect(reportHardCodedValues(['--prune-suppressions'], undefined)).toBe(0)
  expect(
    JSON.parse(readFileSync(checkout.repository + valueBaseline, 'utf8')),
  ).toEqual({ [source]: 1 })
})
