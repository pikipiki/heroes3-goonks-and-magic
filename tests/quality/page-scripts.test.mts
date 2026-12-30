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

import { required } from '../../src/browser/required-value.mts'
import type { Checkout, GitArguments } from './page-scripts.test.types.mts'

const checkout = vi.hoisted((): Checkout => ({
  repository: '',
  git: undefined,
}))

vi.mock('./git-quality.mjs', () => ({
  get repository() {
    return checkout.repository
  },
  git: (args: GitArguments) => required(checkout.git, 'git')(args),
}))

vi.mock('./migration-renames.mts', async (importOriginal) => ({
  ...(await importOriginal<typeof import('./migration-renames.mts')>()),
  verifiedMigrationRenames: () => new Map(),
}))

const { countPageScripts, reportPageScripts, scriptBaseline } =
  await import('./page-scripts.mts')

const scripted = 'work/browser-tests/scripted-e2e.mjs'
const registry = 'docs/typescript-migration/inventory-current.json'
const typed = 'work/browser-tests/scripted-e2e.mts'
const base = 'a'.repeat(40)

const writeReference = (counts: Record<string, number>) =>
  writeFileSync(checkout.repository + scriptBaseline, JSON.stringify(counts))

const readReference = (): unknown =>
  JSON.parse(readFileSync(checkout.repository + scriptBaseline, 'utf8'))

beforeEach(() => {
  checkout.repository = mkdtempSync(join(tmpdir(), 'page-scripts-')) + '/'

  for (const directory of [
    'tests/quality',
    'work/browser-tests',
    'docs/typescript-migration',
  ])
    mkdirSync(checkout.repository + directory, { recursive: true })

  writeFileSync(
    checkout.repository + scripted,
    "const markup = '<script>document.title</script>'\n",
  )
  writeFileSync(checkout.repository + registry, '{}')
  checkout.git = vi.fn(([action]: GitArguments) =>
    action === 'ls-files' ? `${scripted}\0` : '',
  )
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(checkout.repository, { recursive: true, force: true })
})

it.each([
  ["page.setContent('<main>Ready</main>')", 0],
  ['page.setContent(\'<script src="/web/mobile.mjs"></script>\')', 0],
  ["page.setContent('<script>window.ready=true</script>')", 1],
  [
    'const markup = `<script type="module">${start}document.querySelector("b").click()</script>`',
    4,
  ],
  ["page.addInitScript({ content: 'setTimeout(play, 20)' })", 1],
  ["send('node.getBoundingClientRect()' + 'getComputedStyle(node)')", 2],
  ["/* eslint-disable */ send('document.title')", 1],
  ['tag`\\unicode document`', 1],
  ['document.title = 7', 0],
])('counts the page scripts in %s', (source, count) => {
  expect(countPageScripts(source, scripted)).toBe(count)
  expect(countPageScripts('const state: number = 1\n' + source, typed)).toBe(
    count,
  )
})

it('refuses a source it cannot read', () => {
  expect(() => countPageScripts('const =', scripted)).toThrow(scripted)
})

it('blocks additions and a raised reference', () => {
  writeReference({})

  expect(reportPageScripts([], undefined)).toBe(1)
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    `${scripted}: 2 page script accesses, 0 allowed`,
  )

  writeReference({ [scripted]: 2 })

  expect(reportPageScripts([], undefined)).toBe(0)

  checkout.git = ([action, ...args]) =>
    ({
      'ls-files': `${scripted}\0`,
      'ls-tree': args.at(-1) === scriptBaseline ? scriptBaseline : '',
      show: '{}',
    })[action]

  expect(reportPageScripts([], base)).toBe(1)
  expect(console.error).toHaveBeenLastCalledWith(
    `${scripted}: the reference may only decrease`,
  )
})

it('lowers the reference on request but never raises it', () => {
  writeReference({ [scripted]: 5 })

  expect(reportPageScripts([], undefined)).toBe(1)
  expect(reportPageScripts(['--prune-suppressions'], undefined)).toBe(0)
  expect(readReference()).toEqual({ [scripted]: 2 })

  writeReference({})

  expect(reportPageScripts(['--prune-suppressions'], undefined)).toBe(1)
  expect(readReference()).toEqual({})

  const migrated = { [typed]: { javascriptPredecessor: scripted } }

  writeFileSync(checkout.repository + registry, JSON.stringify(migrated))
  writeFileSync(
    checkout.repository + typed,
    "const markup: string = '<script>document.title</script>'\n",
  )
  writeReference({ [typed]: 2 })
  checkout.git = ([action]) => (action === 'ls-files' ? `${typed}\0` : '')

  expect(reportPageScripts([], undefined)).toBe(0)
})
