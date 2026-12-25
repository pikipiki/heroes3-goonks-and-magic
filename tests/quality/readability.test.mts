import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const checkout = vi.hoisted(() => ({
  repository: '',
  git: vi.fn<(command: readonly string[]) => string>(),
}))

vi.mock('./git-quality.mjs', () => checkout)

const { READABILITY_BASELINE, reportReadability } =
  await import('./readability.mts')

const SCENE = 'src/scene.mts'
const TYPES = 'src/scene.d.mts'
const HIDDEN = 'units.filter(Boolean)\n'

function listFiles(command: readonly string[]): string {
  return command.at(-1) === 'src' ? `${SCENE}\0${TYPES}` : ''
}

function write(file: string, text: string): void {
  writeFileSync(checkout.repository + file, text)
}

beforeEach(() => {
  checkout.repository = mkdtempSync(join(tmpdir(), 'readability-')) + '/'
  checkout.git.mockImplementation(listFiles)
  mkdirSync(checkout.repository + 'tests/quality', { recursive: true })
  mkdirSync(checkout.repository + 'src')
  write(SCENE, HIDDEN)
  write(TYPES, 'declare const units: number[]\n')
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(checkout.repository, { recursive: true, force: true })
})

it('accepts the known problems and refuses one more', () => {
  const reference = { [`${SCENE} goonk/explicitPredicates`]: 1 }

  write(READABILITY_BASELINE, JSON.stringify(reference))

  expect(reportReadability([], undefined)).toBe(0)

  write(SCENE, HIDDEN + HIDDEN)

  expect(reportReadability([], undefined)).toBe(1)
  expect(console.error).toHaveBeenCalledWith(
    `${SCENE} goonk/explicitPredicates: 2 readability problems, 1 allowed`,
  )
})
