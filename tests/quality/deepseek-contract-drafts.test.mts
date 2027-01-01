import { resolve } from 'node:path'

import { expect, test } from 'vitest'

import { applyContracts, contractDraft } from './deepseek-contract-drafts.mts'
import { compilerOptions } from './mechanical-typescript-project.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

import type { BrowserDraft } from './deepseek-mechanical-hints.types.mts'

const ROOT = resolve(import.meta.dirname, '../..')
const NAME = 'work/browser-tests/native-hero-sheet.mts'
const HELPER = resolve(ROOT, NAME)
const CALLER = resolve(ROOT, 'work/browser-tests/contract-probe.mts')
const TYPES =
  "import type { NativeSpellbook } from './native-hero-sheet.types.mts'"
const SIGNATURE = 'export function read(book: NativeSpellbook): number'
const ORIGINAL = 'export function read(book) { return book.mana }'
const CONTRACT = TYPES + '\n' + SIGNATURE

test('keeps implementation names, overloads, default values and public types', () => {
  const definition = [
    TYPES,
    'export const selected: NativeSpellbook',
    "export type { NativeSpellbook } from './native-hero-sheet.types.mts'",
    'export function pick<Value extends NativeSpellbook>(book: Value): Value',
    'export function pick<Value extends NativeSpellbook>(book: Value, count?: number): Value',
  ].join('\n')
  const original = 'export function pick(current, limit = 1) { return current }'
  const source = contractDraft(NAME, original, definition)

  expect(source).not.toContain('export const selected')
  expect(source).toContain('export type { NativeSpellbook }')
  expect(source).toContain(
    'pick<Value extends NativeSpellbook>(current: Value, limit: number = 1): Value',
  )
  expect(source).toContain('count?: number')
  expect(
    guardedMigrationDifference(original, source ?? '', NAME),
  ).toBeUndefined()
})

test('ignores self-references and incompatible parameter lists', () => {
  const circular = CONTRACT.replace('.types.mts', '.d.mts')
  const different = ORIGINAL.replace('read(book)', 'read(book, name)')
  const runtime = CONTRACT + '\n' + 'import "./other.mjs"'

  expect(contractDraft(NAME, ORIGINAL, circular)).toBeUndefined()
  expect(contractDraft(NAME, different, CONTRACT)).toBeUndefined()
  expect(contractDraft(NAME, ORIGINAL, runtime)).toBeUndefined()
})

function prepare(argument: string): Map<string, BrowserDraft> {
  const caller =
    "import { read } from './native-hero-sheet.mjs'\nread(" + argument + ')'
  const files = new Map([
    [HELPER, ORIGINAL],
    [CALLER, caller],
  ])
  const results = new Map<string, BrowserDraft>()
  const context = { options: compilerOptions(), roots: [CALLER] }

  applyContracts(files, results, context, ROOT, (filename) =>
    filename === NAME.replace('.mts', '.d.mts') ? CONTRACT : undefined,
  )

  return results
}

test('rejects a signature that would break a caller even when the helper compiles', () => {
  const valid = prepare('{mana: 1}')
  const incompatible = prepare('false')

  expect(valid.get(HELPER)?.source).toContain('book: NativeSpellbook')
  expect(valid.get(HELPER)?.diagnostics).toEqual([])
  expect(incompatible.size).toBe(0)
})

test('keeps earlier annotations and rejects executable overloads', () => {
  const sources = [
    ORIGINAL.replace('read(', 'other('),
    ORIGINAL.replace(') {', '): number {'),
    ORIGINAL.replace('(book)', '(book: NativeSpellbook)'),
    ORIGINAL.replace('(book)', '(...book)'),
  ]
  const injected = CONTRACT + ' { return 0 }\n' + SIGNATURE
  const optional = CONTRACT.replace('book:', 'book?:')
  const moduleSource = "import 'node:fs'\n" + ORIGINAL

  for (const source of sources) {
    expect(contractDraft(NAME, source, CONTRACT)).toBeUndefined()
  }

  expect(contractDraft(NAME, ORIGINAL, injected)).toBeUndefined()
  expect(contractDraft(NAME, moduleSource, optional)).toContain(
    'book?: NativeSpellbook',
  )
})

test('keeps a better existing draft and never touches other directories', () => {
  const outside = resolve(ROOT, 'tests/other.mts')
  const files = new Map([
    [HELPER, ORIGINAL],
    [outside, ORIGINAL],
  ])
  const changed = {
    source: ORIGINAL.replace('read(book)', 'read(book: {mana: number})'),
    diagnostics: [],
  }
  const drafts = new Map([[HELPER, changed]])
  const context = { options: compilerOptions(), roots: [] }
  const paths: string[] = []

  applyContracts(files, drafts, context, ROOT, (filename) => {
    paths.push(filename)

    return CONTRACT
  })

  applyContracts(files, drafts, context, ROOT, () => TYPES)
  applyContracts(files, drafts, context, ROOT, () => undefined)

  expect(paths).toEqual(['work/browser-tests/native-hero-sheet.d.mts'])
  expect(drafts.get(HELPER)).toBe(changed)
})

test('requires a strict reduction in errors and preserves unrelated diagnostics', () => {
  const helper = ORIGINAL + '\nexport function other(value) { return value }'
  const outside = resolve(ROOT, 'tests/other.mts')
  const files = new Map([
    [HELPER, helper],
    [outside, 'export const invalid: string = false'],
  ])
  const drafts = new Map<string, BrowserDraft>()
  const context = { options: compilerOptions(), roots: [] }
  const wrongResult = CONTRACT.replace(': number', ': string')

  applyContracts(files, drafts, context, ROOT, () => wrongResult)

  expect(drafts.size).toBe(0)

  applyContracts(files, drafts, context, ROOT, () => CONTRACT)

  expect(drafts.get(HELPER)?.diagnostics).toHaveLength(1)
  expect(drafts.get(HELPER)?.diagnostics[0]).toContain("Parameter 'value'")
})
