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

const checkout = vi.hoisted(() => ({ repository: '', git: undefined }))

vi.mock('./git-quality.mjs', () => ({
  get repository() {
    return checkout.repository
  },
  git: (args) => checkout.git(args),
}))

const { countPageScripts, reportPageScripts, scriptBaseline } =
  await import('./page-scripts.mjs')

const scripted = 'work/browser-tests/scripted-e2e.mjs'
const base = 'a'.repeat(40)

const writeReference = (counts) =>
  writeFileSync(checkout.repository + scriptBaseline, JSON.stringify(counts))

const readReference = () =>
  JSON.parse(readFileSync(checkout.repository + scriptBaseline, 'utf8'))

beforeEach(() => {
  checkout.repository = mkdtempSync(join(tmpdir(), 'page-scripts-')) + '/'

  for (const directory of ['tests/quality', 'work/browser-tests'])
    mkdirSync(checkout.repository + directory, { recursive: true })

  writeFileSync(
    checkout.repository + scripted,
    "const markup = '<script>document.title</script>'\n",
  )
  checkout.git = vi.fn(([action]) =>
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

  checkout.git = ([action]) =>
    ({ 'ls-files': `${scripted}\0`, 'ls-tree': scriptBaseline, show: '{}' })[
      action
    ]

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
})
