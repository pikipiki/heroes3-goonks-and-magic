import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import {
  digestParameterDraft,
  mediaTableDraft,
  browserAnnotationDiagnostic,
} from './deepseek-browser-parameters.mts'
import { sameErasedModule } from './check-erased-module.mts'
import {
  mechanicalHints,
  prepareBrowserDrafts,
} from './deepseek-mechanical-hints.mts'
import {
  compilerDiagnostics,
  compilerOptions,
  virtualProject,
} from './mechanical-typescript-project.mts'

const INCREMENT = resolve(import.meta.dirname, 'increment-probe.mts')
const UNKNOWN_INPUT = resolve(import.meta.dirname, 'unknown-input-probe.mts')
const RECORDED = resolve(import.meta.dirname, 'recorded-probe.mts')
const ARROW = resolve(import.meta.dirname, 'multi-parameter-probe.mts')
const ARROW_SOURCE =
  'export const wrap = (primary, secondary) => ({ primary, secondary })'
const OUTSIDE_BROWSER = resolve(
  import.meta.dirname,
  'outside-browser-probe.mts',
)
const INCREMENT_SOURCE =
  'export function increment(amount) { return amount + 1 }'
const BROWSER_CASES = [
  { label: 'role', method: 'getByRole("button")', count: 1 },
  { label: 'screenshot', method: 'screenshot()', count: 1 },
  {
    label: 'response',
    method: 'waitForResponse((response) => response.ok())',
    count: 2,
  },
  { label: 'workers', method: 'workers()', count: 1 },
].map(({ label, method, count }) => {
  const filename = resolve(
    import.meta.dirname,
    `../../work/browser-tests/${label}-probe.mts`,
  )
  const original = `export function readPage(page) { return page.${method} }`

  return { filename, original, method, count }
})
const BROWSER_SOURCES = BROWSER_CASES.map(
  ({ filename, original }): [string, string] => [filename, original],
)
const CORE_SOURCES = new Map([
  [INCREMENT, INCREMENT_SOURCE],
  [ARROW, ARROW_SOURCE],
  [UNKNOWN_INPUT, 'export function read(input) { return input.whatever }'],
  [
    RECORDED,
    [
      'const recorded = []',
      "export function record() { recorded.push('ready') }",
      'export function read() { return recorded }',
    ].join('\n'),
  ],
  [
    OUTSIDE_BROWSER,
    'export function button(page) { return page.getByRole("button") }',
  ],
])

function reviewFixtures(sources: ReadonlyMap<string, string>): {
  diagnostics: ReturnType<typeof compilerDiagnostics>
  results: ReturnType<typeof mechanicalHints>
} {
  const options = { ...compilerOptions(), types: [] }
  const project = virtualProject(sources, options)
  const diagnostics = compilerDiagnostics(project, new Set(sources.keys()))
  const results = mechanicalHints(sources, options, diagnostics)

  return { diagnostics, results }
}

let coreReview: ReturnType<typeof reviewFixtures> | undefined
let browserReview: ReturnType<typeof reviewFixtures> | undefined

function reviewCore(): ReturnType<typeof reviewFixtures> {
  coreReview ??= reviewFixtures(CORE_SOURCES)

  return coreReview
}

function reviewBrowser(): ReturnType<typeof reviewFixtures> {
  browserReview ??= reviewFixtures(new Map(BROWSER_SOURCES))

  return browserReview
}

test('reports only inferred changes that remove errors and retain the executable code', () => {
  const { diagnostics, results } = reviewCore()
  const result = results.get(INCREMENT)
  const annotation = result?.annotations[0]

  expect(diagnostics.get(INCREMENT)).toHaveLength(1)
  expect(annotation?.line).toBe(1)
  expect(annotation?.before).toBe(INCREMENT_SOURCE)
  expect(annotation?.after).toContain('amount: number')
  expect(sameErasedModule(INCREMENT_SOURCE, annotation?.after ?? '')).toBe(true)
  expect(result?.remainingDiagnostics).toEqual([])
})

test('leaves a candidate without compiler improvement for review', () => {
  const { diagnostics, results } = reviewCore()

  expect(diagnostics.get(UNKNOWN_INPUT)).toHaveLength(1)
  expect(results.has(UNKNOWN_INPUT)).toBe(false)
})

test('provides an erased array type to the offer preparer', () => {
  const { results } = reviewCore()
  const result = results.get(RECORDED)
  const annotation = result?.annotations[0]

  expect(annotation?.line).toBe(1)
  expect(annotation?.after).toMatch(
    /^const recorded: (?:Array<string>|string\[\]) = \[\]$/u,
  )
  expect(result?.remainingDiagnostics).toEqual([])
})

test.each(BROWSER_CASES)(
  'infers a Playwright Page from $method in browser scripts',
  ({ filename, original, count }) => {
    const { diagnostics, results } = reviewBrowser()
    const result = results.get(filename)
    const annotation = result?.annotations[0]

    expect(diagnostics.get(filename)).toHaveLength(count)
    expect(annotation?.after).toContain('page: import("playwright-core").Page')
    expect(sameErasedModule(original, annotation?.after ?? '')).toBe(true)
    expect(result?.remainingDiagnostics).toEqual([])
  },
)

test('does not apply the Playwright contract outside the browser scripts', () => {
  const { results } = reviewCore()

  expect(results.has(OUTSIDE_BROWSER)).toBe(false)
})

test('keeps multiple arrow parameters inside the existing parenthesis pair', () => {
  const { results } = reviewCore()
  const result = results.get(ARROW)
  const annotation = result?.annotations[0]

  expect(annotation?.after).toContain('(primary: unknown, secondary: unknown)')
  expect(sameErasedModule(ARROW_SOURCE, annotation?.after ?? '')).toBe(true)
  expect(result?.remainingDiagnostics).toEqual([])
})

test('keeps only primitive test annotations compatible with all consumers', () => {
  const root = resolve(import.meta.dirname, '../..')
  const directory = resolve(root, 'work/browser-tests')
  const valid = resolve(directory, 'increment-probe.mts')
  const arrowTest = resolve(root, 'tests/arrow.test.mts')
  const arrowSource = 'export const double = amount => amount * 2'
  const nodeTest = resolve(root, 'tests/increment.test.mts')
  const qualityTest = resolve(root, 'tests/quality/increment.dom.test.mts')
  const fixture = resolve(root, 'tests/fixtures/increment.test.mts')
  const shared = resolve(directory, 'shared-probe.mts')
  const consumer = resolve(directory, 'consumer-probe.mts')
  const unknownInput = resolve(directory, 'unknown-probe.mts')
  const files = new Map([
    [valid, INCREMENT_SOURCE],
    [nodeTest, INCREMENT_SOURCE],
    [arrowTest, arrowSource],
    [qualityTest, INCREMENT_SOURCE],
    [fixture, INCREMENT_SOURCE],
    [shared, INCREMENT_SOURCE],
    [
      consumer,
      "import { increment } from './shared-probe.mts'\nincrement('text')",
    ],
    [unknownInput, 'export function keep(value) { return value }'],
    [INCREMENT, INCREMENT_SOURCE],
  ])
  const options = { ...compilerOptions(), types: [] }
  const project = virtualProject(files, options)
  const diagnostics = compilerDiagnostics(project)
  const results = prepareBrowserDrafts(
    files,
    options,
    project,
    diagnostics,
    root,
  )
  const accepted = results.get(valid)
  const arrow = results.get(arrowTest)

  expect(diagnostics.has(consumer)).toBe(false)
  expect(diagnostics.get(shared)).toHaveLength(1)
  expect(accepted?.source).toContain('amount: number')
  expect(accepted?.diagnostics).toEqual([])
  expect(sameErasedModule(INCREMENT_SOURCE, accepted?.source ?? '')).toBe(true)
  expect(arrow?.source).toBe(
    'export const double = (amount: number) => amount * 2',
  )
  expect(arrow?.diagnostics).toEqual([])
  expect(sameErasedModule(arrowSource, arrow?.source ?? '')).toBe(true)
  expect(results.get(nodeTest)).toEqual(accepted)
  expect(results.get(qualityTest)).toEqual(accepted)
  expect(results.has(fixture)).toBe(false)
  expect(results.has(shared)).toBe(false)
  expect(results.has(unknownInput)).toBe(false)
  expect(results.has(INCREMENT)).toBe(false)
})

const HASH_SOURCE = `import { createHash } from 'node:crypto'
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')`
const HASH_TARGET = 'work/browser-tests/capture-probe.mts'

test('types the Node digest input once without changing the hash', () => {
  const proposal = digestParameterDraft(HASH_SOURCE, HASH_TARGET)

  expect(proposal).toContain("import type { BinaryLike } from 'node:crypto'")
  expect(proposal).toContain('const hash: (bytes: BinaryLike) => string')
  expect(sameErasedModule(HASH_SOURCE, proposal)).toBe(true)
  expect(digestParameterDraft(proposal, HASH_TARGET)).toBe(proposal)
})

test.each([
  HASH_SOURCE.replace('node:crypto', './custom.mts'),
  HASH_SOURCE.replace('createHash }', 'other as createHash }'),
  HASH_SOURCE.replace('bytes)', 'message)'),
  HASH_SOURCE.replace('const hash', 'let hash'),
  HASH_SOURCE.replace('const hash', 'const hash: Digest'),
  HASH_SOURCE.replace('update(bytes)', 'update(bytes, encoding)'),
  HASH_SOURCE + '\nfunction probe(createHash) { return createHash() }',
])('ignores ambiguous or different digest contracts %s', (source) => {
  const proposal = digestParameterDraft(source, HASH_TARGET)

  expect(proposal).toBe(source)
})

const MIME_SOURCE = `import { extname } from 'node:path'
const mimes = { '.js': 'text/javascript' }
const result = mimes[extname('file.css')]`

test('keeps missing extensions optional and preserves the lookup', () => {
  const proposal = mediaTableDraft(MIME_SOURCE, HASH_TARGET)

  expect(proposal).toContain('mimes: Partial<Record<string, string>>')
  expect(sameErasedModule(MIME_SOURCE, proposal)).toBe(true)
  expect(mediaTableDraft(proposal, HASH_TARGET)).toBe(proposal)
  expect(browserAnnotationDiagnostic('mime', 'TS7006: Parameter')).toBe(false)
})

test.each([
  MIME_SOURCE.replace('node:path', './other.mts'),
  MIME_SOURCE.replace("'.js'", 'filename'),
  MIME_SOURCE.replace("'text/javascript'", 'undefined'),
  MIME_SOURCE.replace('const mimes', 'let mimes'),
  MIME_SOURCE.replace('const mimes', 'const mimes: Types'),
])('leaves other extension maps untouched %s', (source) => {
  const proposal = mediaTableDraft(source, HASH_TARGET)

  expect(proposal).toBe(source)
})

test('keeps the Playwright page contract when the MIME lookup can be missing', () => {
  const root = resolve(import.meta.dirname, '../..')
  const filename = resolve(root, HASH_TARGET)
  const source = `import { extname } from 'node:path'
const mime = { '.js': 'text/javascript' }
export function capture(page) {
 return page.route('**', route => route.fulfill({ contentType: mime[extname('asset.css')] }))
}`
  const files = new Map([[filename, source]])
  const options = compilerOptions()
  const project = virtualProject(files, options)
  const diagnostics = compilerDiagnostics(project)
  const results = prepareBrowserDrafts(
    files,
    options,
    project,
    diagnostics,
    root,
  )
  const draft = results.get(filename)

  expect(draft?.source).toContain('page: Page')
  expect(draft?.source).not.toContain('Partial<Record')
  expect(draft?.diagnostics).toHaveLength(1)
  expect(draft?.diagnostics[0]).toContain('TS7053')
  expect(sameErasedModule(source, draft?.source ?? '')).toBe(true)
})

test('infers fixture assignments only in active tests without new diagnostics', () => {
  const root = resolve(import.meta.dirname, '../..')
  const active = resolve(root, 'tests/quality/player.dom.test.mts')
  const broken = resolve(root, 'tests/player.test.mts')
  const frozen = resolve(root, 'tests/fixtures/player.test.mts')
  const annotation = 'player: ReturnType<typeof installPlayer>'
  const source = `function installPlayer() { return { score: 1 } }
let player
export function mount() { player = installPlayer() }
export function score() { return player.score }`
  const mixed = `${source}
let second
export function start() { second = installPlayer() }
export function points() { return second.missing }`
  const files = new Map([
    [active, source],
    [broken, mixed],
    [frozen, source],
  ])
  const options = { ...compilerOptions(), types: [] }
  const project = virtualProject(files, options)
  const diagnostics = compilerDiagnostics(project)
  const results = prepareBrowserDrafts(
    files,
    options,
    project,
    diagnostics,
    root,
  )
  const accepted = results.get(active)

  expect(diagnostics.get(active)).toHaveLength(2)
  expect(accepted?.source).toContain(annotation)
  expect(accepted?.diagnostics).toEqual([])
  expect(sameErasedModule(source, accepted?.source ?? '')).toBe(true)
  expect(results.get(broken)?.source).toContain(annotation)
  expect(results.get(broken)?.source).not.toContain('second:')
  expect(results.get(broken)?.diagnostics).toHaveLength(2)
  expect(results.has(frozen)).toBe(false)
})
