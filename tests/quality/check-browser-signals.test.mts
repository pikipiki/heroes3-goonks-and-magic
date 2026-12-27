import { afterEach, beforeEach, expect, it, vi } from 'vitest'

const signals = vi.hoisted(() => vi.fn())
const scripts = vi.hoisted(() => vi.fn())
const values = vi.hoisted(() => vi.fn())
const markup = vi.hoisted(() => vi.fn())
const writing = vi.hoisted(() => vi.fn())
const structure = vi.hoisted(() => vi.fn())
const javascript = vi.hoisted(() => vi.fn())
const readability = vi.hoisted(() => vi.fn())

vi.mock('./browser-signals.mjs', () => ({ reportBrowserSignals: signals }))
vi.mock('./page-scripts.mjs', () => ({ reportPageScripts: scripts }))
vi.mock('./hard-coded-values.mjs', () => ({ reportHardCodedValues: values }))
vi.mock('./text-markup.mjs', () => ({ reportTextMarkup: markup }))
vi.mock('./writing-rules.mjs', () => ({ reportWritingRules: writing }))
vi.mock('./code-structure.mts', () => ({ reportCodeStructure: structure }))
vi.mock('./handwritten-javascript.mts', () => ({
  reportHandwrittenJavascript: javascript,
}))
vi.mock('./readability.mts', () => ({ reportReadability: readability }))

const { exitCode } = process
const base = 'a'.repeat(40)

beforeEach(() => {
  vi.resetModules()
  vi.clearAllMocks()
  vi.stubEnv('QUALITY_BASE', base)
})

afterEach(() => {
  process.exitCode = exitCode
  vi.unstubAllEnvs()
})

it.each([
  ['passes when every reference holds', [0, 0, 0, 0, 0, 0, 0, 0], 0],
  [
    'fails when the browser signal reference is exceeded',
    [1, 0, 0, 0, 0, 0, 0, 0],
    1,
  ],
  [
    'fails when the page script reference is exceeded',
    [0, 1, 0, 0, 0, 0, 0, 0],
    1,
  ],
  [
    'fails when the hard-coded value reference is exceeded',
    [0, 0, 1, 0, 0, 0, 0, 0],
    1,
  ],
  [
    'fails when the text markup reference is exceeded',
    [0, 0, 0, 1, 0, 0, 0, 0],
    1,
  ],
  [
    'fails when the writing rule reference is exceeded',
    [0, 0, 0, 0, 1, 0, 0, 0],
    1,
  ],
  [
    'fails when the structure reference is exceeded',
    [0, 0, 0, 0, 0, 1, 0, 0],
    1,
  ],
  ['fails when a JavaScript file is added', [0, 0, 0, 0, 0, 0, 1, 0], 1],
  ['fails when a new file is hard to read', [0, 0, 0, 0, 0, 0, 0, 1], 1],
])('%s', async (_title, results, expected) => {
  const reports = [
    signals,
    scripts,
    values,
    markup,
    writing,
    structure,
    javascript,
    readability,
  ]

  reports.forEach((report, index) => report.mockReturnValue(results[index]))

  await import('./check-browser-signals.mjs')

  expect(process.exitCode).toBe(expected)

  for (const report of reports)
    expect(report).toHaveBeenCalledExactlyOnceWith(process.argv, base)
})
