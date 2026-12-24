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

const checkout = vi.hoisted(() => ({ repository: '', files: [] }))
vi.mock('./git-quality.mjs', () => ({
  get repository() {
    return checkout.repository
  },
  git: ([, , , directory]) =>
    checkout.files.filter((file) => file.startsWith(directory)).join('\0'),
}))

const { reportCodeStructure, structureBaseline, structureProblems } =
  await import('./code-structure.mjs')

const scene = 'src/browser/scene.mts'
const sceneTest = 'tests/quality/scene.test.mjs'
const sources = {
  [scene]: 'const run = 1\nif (run) open()\nclose()\n',
  'src/browser/tidy.mts': 'close()\n',
  'src/browser/scene.d.mts': 'declare const run: number\n',
  [sceneTest]: 'const size = 1\nexpect(size).toBe(1)\n',
  'tests/quality/scene.mjs': 'const run = 1\n',
}
const reference = {
  [`${scene} id-length`]: 1,
  [`${scene} goonk/blankLines`]: 1,
  [`${sceneTest} goonk/blankLines`]: 1,
}

function write(file, text) {
  writeFileSync(checkout.repository + file, text)
}

beforeEach(() => {
  checkout.repository = mkdtempSync(join(tmpdir(), 'code-structure-')) + '/'
  checkout.files = Object.keys(sources)
  mkdirSync(checkout.repository + 'tests/quality', { recursive: true })
  mkdirSync(checkout.repository + 'src/browser', { recursive: true })
  for (const [file, text] of Object.entries(sources)) write(file, text)

  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(checkout.repository, { recursive: true, force: true })
})

it('accepts the known problems and refuses one more', () => {
  write(structureBaseline, JSON.stringify(reference))

  expect(reportCodeStructure([], undefined)).toBe(0)

  write(scene, sources[scene] + 'let key = 1\n')

  expect(reportCodeStructure([], undefined)).toBe(1)
  expect(console.error).toHaveBeenCalledWith(
    `${scene} id-length: 2 code structure problems, 1 allowed`,
  )
})

it('lowers the reference on request', () => {
  write(structureBaseline, JSON.stringify(reference))
  write(sceneTest, 'const size = 1\n\nexpect(size).toBe(1)\n')

  expect(reportCodeStructure(['--prune-suppressions'], undefined)).toBe(0)
  expect(
    JSON.parse(readFileSync(checkout.repository + structureBaseline, 'utf8')),
  ).toEqual({
    [`${scene} id-length`]: 1,
    [`${scene} goonk/blankLines`]: 1,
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
  expect(structureProblems(code, scene)).toEqual([rule])
})

it('accepts a function that follows a declared type', () => {
  expect(structureProblems('const show: Show = () => 1', scene)).toEqual([])
})

it('stops on a source that cannot be read', () => {
  expect(() => structureProblems('const = 1', scene)).toThrow(scene)
})
