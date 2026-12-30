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

import type { Mock } from 'vitest'

declare const console: { error: Mock<(...values: unknown[]) => void> }

const checkout = vi.hoisted((): { repository: string; files: string[] } => ({
  repository: '',
  files: [],
}))

vi.mock('./git-quality.mjs', () => ({
  get repository() {
    return checkout.repository
  },
  git: ([, , , directory]: [string, string, string, string]) =>
    checkout.files.filter((file) => file.startsWith(directory)).join('\0'),
}))

const { countTextMarkup, markupBaseline, reportTextMarkup } =
  await import('./text-markup.mts')

const source = 'src/browser/tavern.mts'
const handwritten = 'web/mobile.mjs'

const writeReference = (counts: Record<string, number>) =>
  writeFileSync(checkout.repository + markupBaseline, JSON.stringify(counts))

beforeEach(() => {
  checkout.repository = mkdtempSync(join(tmpdir(), 'text-markup-')) + '/'
  checkout.files = [
    source,
    'src/browser/tavern.d.mts',
    'web/tavern.mjs',
    'web/ui/mui-runtime.mjs',
    handwritten,
  ]

  for (const directory of ['tests/quality', 'src/browser', 'web/ui'])
    mkdirSync(checkout.repository + directory, { recursive: true })

  for (const file of checkout.files)
    writeFileSync(checkout.repository + file, "panel.innerHTML = '<b>1</b>'\n")

  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(checkout.repository, { recursive: true, force: true })
})

it.each([
  ["import { renderMarkup } from './render.mjs'", source, 0],
  ["export { renderMarkup } from './render.mjs'", source, 0],
  ["import { renderMarkup as write } from './render.mjs'", source, 0],
  ["renderMarkup(panel, '<p>text</p>')", source, 1],
  ['const tools = { renderMarkup }', source, 2],
  ["panel.insertAdjacentHTML('beforeend', text)", source, 1],
  ['const saved: string = panel.outerHTML', source, 1],
  [
    'const Panel = () => <div dangerouslySetInnerHTML={{ __html: text }} />',
    'src/ui/panel.tsx',
    1,
  ],
  ['const Panel = () => <p>{text}</p>', 'src/ui/panel.jsx', 0],
  ['/* eslint-disable */ panel.innerHTML = text', source, 1],
])('counts the text markup in %s', (code, file, count) => {
  expect(countTextMarkup(code, file)).toBe(count)
})

it('refuses a source it cannot read', () => {
  expect(() => countTextMarkup('const =', source)).toThrow(source)
})

it('blocks new text markup in written sources and lowers the reference', () => {
  writeReference({})

  expect(reportTextMarkup([], undefined)).toBe(1)
  expect(console.error.mock.calls).toEqual([
    [`${source}: 1 text markup writers, 0 allowed`],
    [`${handwritten}: 1 text markup writers, 0 allowed`],
  ])

  writeReference({ [source]: 3, [handwritten]: 1 })

  expect(reportTextMarkup(['--prune-suppressions'], undefined)).toBe(0)
  expect(
    JSON.parse(readFileSync(checkout.repository + markupBaseline, 'utf8')),
  ).toEqual({ [source]: 1, [handwritten]: 1 })
})
