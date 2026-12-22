import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  browserModules,
  emitBrowserModule,
  main,
  syncBrowserModules,
} from './browser-modules.mjs'

const projectRoot = resolve(import.meta.dirname, '../..')
const toolPath = fileURLToPath(
  new URL('./browser-modules.mjs', import.meta.url),
)
const originalArgv = process.argv
const originalExitCode = process.exitCode
const modules = { 'source.mts': 'output.mjs' }
let root

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'browser-modules-'))
  writeFileSync(
    join(root, 'source.mts'),
    'export const double = (value: number): number => value * 2\n',
  )
  writeFileSync(join(root, 'output.mjs'), 'export const outdated = true\n')
})

afterEach(() => {
  process.argv = originalArgv
  process.exitCode = originalExitCode
  vi.restoreAllMocks()
  vi.resetModules()
  rmSync(root, { recursive: true, force: true })
})

it('emits plain modules without types and in a reproducible way', async () => {
  const source = 'export const size = (width: number): number => width\n'
  const emitted = await emitBrowserModule(source)
  expect(emitted).toBe('export const size = (width) => width\n')
  expect(await emitBrowserModule(source)).toBe(emitted)
})

it('reports an outdated module without rewriting it', async () => {
  const error = vi.fn()
  expect(await main(['--check'], { root, modules, error })).toBe(1)
  expect(error).toHaveBeenCalledWith(
    'output.mjs does not match its TypeScript source.',
  )
  expect(readFileSync(join(root, 'output.mjs'), 'utf8')).toContain('outdated')
})

it('writes the module and then accepts it', async () => {
  const error = vi.fn()
  expect(await main([], { root, modules, error })).toBe(0)
  expect(await main(['--check'], { root, modules, error })).toBe(0)
  expect(error).not.toHaveBeenCalled()
})

it('keeps the published modules identical to their sources', async () => {
  expect(
    await syncBrowserModules(projectRoot, {
      check: true,
      modules: browserModules,
    }),
  ).toEqual([])
})

it('checks the repository when executed directly', async () => {
  process.argv = [process.execPath, toolPath, '--check']
  vi.resetModules()
  await import('./browser-modules.mjs')
  expect(process.exitCode).toBe(0)
})
