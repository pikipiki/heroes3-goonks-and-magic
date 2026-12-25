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

const checkout = vi.hoisted(() => ({
  repository: '',
  git: vi.fn<(command: readonly string[]) => string>(),
}))

vi.mock('./git-quality.mjs', () => checkout)

const { reportCodeStructure, STRUCTURE_BASELINE, structureProblems } =
  await import('./code-structure.mts')

const SCENE = 'src/browser/scene.mts'
const SCENE_TEST = 'tests/quality/scene.test.mjs'
const SOURCES = {
  [SCENE]: 'const run = 1\nif (run) open()\nclose()\n',
  'src/browser/tidy.mts': 'close()\n',
  'src/browser/scene.d.mts': 'declare const run: number\n',
  [SCENE_TEST]: 'const size = 1\nexpect(size).toBe(1)\n',
  'tests/quality/scene.mjs': 'const run = 1\n',
  'tests/quality/scene.mts': 'const run = 1\n',
}
const REFERENCE = {
  [`${SCENE} id-length`]: 1,
  [`${SCENE} goonk/blankLines`]: 1,
  [`${SCENE_TEST} goonk/blankLines`]: 1,
  'tests/quality/scene.mts id-length': 1,
}

function listFiles(command: readonly string[]): string {
  const directory = String(command.at(-1))

  return Object.keys(SOURCES)
    .filter((file) => file.startsWith(directory))
    .join('\0')
}

function write(file: string, text: string): void {
  writeFileSync(checkout.repository + file, text)
}

beforeEach(() => {
  checkout.repository = mkdtempSync(join(tmpdir(), 'code-structure-')) + '/'
  checkout.git.mockImplementation(listFiles)
  mkdirSync(checkout.repository + 'tests/quality', { recursive: true })
  mkdirSync(checkout.repository + 'src/browser', { recursive: true })

  for (const [file, text] of Object.entries(SOURCES)) write(file, text)

  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(checkout.repository, { recursive: true, force: true })
})

it('accepts the known problems and refuses one more', () => {
  write(STRUCTURE_BASELINE, JSON.stringify(REFERENCE))

  expect(reportCodeStructure([], undefined)).toBe(0)

  write(SCENE, SOURCES[SCENE] + 'let key = 1\n')

  expect(reportCodeStructure([], undefined)).toBe(1)
  expect(console.error).toHaveBeenCalledWith(
    `${SCENE} id-length: 2 code structure problems, 1 allowed`,
  )
})

it('lowers the reference on request', () => {
  write(STRUCTURE_BASELINE, JSON.stringify(REFERENCE))
  write(SCENE_TEST, 'const size = 1\n\nexpect(size).toBe(1)\n')

  expect(reportCodeStructure(['--prune-suppressions'], undefined)).toBe(0)
  expect(
    JSON.parse(readFileSync(checkout.repository + STRUCTURE_BASELINE, 'utf8')),
  ).toEqual({
    [`${SCENE} id-length`]: 1,
    [`${SCENE} goonk/blankLines`]: 1,
    'tests/quality/scene.mts id-length': 1,
  })
})

it.each([
  ['a short name', 'const row = 1', 'id-length'],
  [
    'a short name taken from an object',
    'const { row } = unit',
    'no-restricted-syntax',
  ],
  ['a vague name', 'const data = 1', 'id-denylist'],
  ['an arrow function with a name', 'const show = () => 1', 'func-style'],
])('refuses %s', (_name, code, rule) => {
  expect(structureProblems(code, SCENE)).toEqual([rule])
})

it.each([
  ['const view: View = () => within(menu)'],
  ['function view(): Queries { return within(menu) }'],
])('asks the test to query the element directly: %s', (code) => {
  expect(structureProblems(code, SCENE_TEST)).toEqual(['goonk/directQueries'])
})

it('accepts a named query and a query prepared in several steps', () => {
  expect(
    structureProblems(
      "const title: Title = () => within(menu).getByRole('heading')",
      SCENE_TEST,
    ),
  ).toEqual([])
  expect(
    structureProblems(
      'function view(): Queries {\n  open()\n\n  return within(menu)\n}',
      SCENE_TEST,
    ),
  ).toEqual([])
})

it('accepts a function that follows a declared type', () => {
  expect(structureProblems('const show: Show = () => 1', SCENE)).toEqual([])
})

it('stops on a source that cannot be read', () => {
  expect(() => structureProblems('const = 1', SCENE)).toThrow(SCENE)
})
