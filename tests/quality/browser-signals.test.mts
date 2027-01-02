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
import type { SignalCheckout } from './browser-signals.test.types.mts'
import type { GitArguments } from './page-scripts.test.types.mts'

const checkout = vi.hoisted((): SignalCheckout => ({
  repository: '',
  git: undefined,
  renames: new Map(),
}))

vi.mock('./git-quality.mjs', () => ({
  get repository() {
    return checkout.repository
  },
  git: (args: GitArguments) => required(checkout.git, 'git')(args),
}))

vi.mock(import('./migration-renames.mts'), async (load) => ({
  ...(await load()),
  verifiedMigrationRenames: () => checkout.renames,
}))

const {
  countSignals,
  reportBrowserSignals,
  reportCounts,
  signalBaseline,
  signalProblems,
} = await import('./browser-signals.mts')

const dispatching = 'tests/quality/dispatching.mjs'
const quiet = 'tests/quality/quiet.mjs'
const base = 'a'.repeat(40)
const migrationRegistry = 'docs/typescript-migration/inventory-current.json'

const writeReference = (counts: Record<string, number>) =>
  writeFileSync(checkout.repository + signalBaseline, JSON.stringify(counts))

const readReference = (): unknown =>
  JSON.parse(readFileSync(checkout.repository + signalBaseline, 'utf8'))

beforeEach(() => {
  checkout.renames.clear()
  checkout.repository = mkdtempSync(join(tmpdir(), 'browser-signals-')) + '/'
  mkdirSync(checkout.repository + 'tests/quality', { recursive: true })
  mkdirSync(checkout.repository + 'docs/typescript-migration', {
    recursive: true,
  })
  writeFileSync(checkout.repository + migrationRegistry, '{}')
  writeFileSync(checkout.repository + dispatching, 'icon.dispatchEvent(load)\n')
  writeFileSync(checkout.repository + quiet, 'export const quiet = 1\n')
  checkout.git = vi.fn(([action]: GitArguments) =>
    action === 'ls-files'
      ? `${dispatching}\0${quiet}\0${signalBaseline}\0`
      : '',
  )
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
  rmSync(checkout.repository, { recursive: true, force: true })
})

const signals = "'./browser-signal-fixtures.mjs'"

it.each([
  ["button.dispatchEvent(new Event('change'))", 1],
  ["button['dispatch' + 'Event'](change)", 1],
  ["import { fireEvent as send } from 'storybook/test'", 1],
  [`import { failImage as fail } from ${signals}; fail(icon); fail(art)`, 2],
  [`import * as signals from ${signals}; signals.failImage(icon)`, 1],
  [`export { failImage } from ${signals}`, 1],
  [`export * from ${signals}`, 1],
  [`const { failImage } = await import(${signals})`, 1],
  ['/* eslint-disable */ button.dispatchEvent(change)', 1],
  ["import { screen } from 'storybook/test'; screen.debug()", 0],
  ["export { screen } from 'storybook/test'", 0],
  ["export * from 'storybook/test'", 0],
  ["const { screen } = await import('storybook/test')", 0],
])('counts the browser signals in %s', (source, count) => {
  expect(countSignals(source, 'tests/quality/sample.mjs')).toBe(count)
})

it('leaves direct events in DOM tests to the lint rule', () => {
  const source = `import { failImage } from ${signals}; failImage(icon); icon.dispatchEvent(load)`

  expect(countSignals(source, 'tests/quality/sample.dom.test.mjs')).toBe(1)
})

it('keeps counting imported signals in a TypeScript DOM test', () => {
  const source = `import { signalWindow } from ${signals}; const target: Window = window; signalWindow('blur', target)`

  expect(countSignals(source, 'tests/quality/sample.dom.test.mts')).toBe(1)
})

it('refuses a source it cannot read', () => {
  expect(() => countSignals('const =', 'tests/quality/sample.mjs')).toThrow(
    'tests/quality/sample.mjs',
  )
})

it('blocks additions, unrecorded reductions and a raised reference', () => {
  expect(signalProblems({ first: 2 }, { first: 2 }, { first: 3 })).toEqual([])
  expect(signalProblems({ first: 1 }, {})).toEqual([
    'first: 1 browser signals, 0 allowed',
  ])
  expect(signalProblems({}, { first: 1 })).toEqual([
    'first: lower the reference from 1 to 0',
  ])
  expect(signalProblems({ first: 2 }, { first: 2 }, { first: 1 })).toEqual([
    'first: the reference may only decrease',
  ])
  expect(signalProblems({ first: 1 }, { first: 1 }, {})).toEqual([
    'first: the reference may only decrease',
  ])
})

it('reports a new signal and accepts the recorded count', () => {
  writeReference({})

  expect(reportBrowserSignals([], undefined)).toBe(1)
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    `${dispatching}: 1 browser signals, 0 allowed`,
  )

  writeReference({ [dispatching]: 1 })

  expect(reportBrowserSignals([], '0'.repeat(40))).toBe(0)
  expect(reportBrowserSignals([], base)).toBe(0)
})

it('compares the reference with the previous revision', () => {
  writeReference({ [dispatching]: 1 })

  const listFiles = required(checkout.git, 'git')

  checkout.git = ([action, target]) => {
    if (action === 'show') return '{}'

    return action === 'ls-tree' && target === '--name-only'
      ? signalBaseline
      : listFiles([action])
  }

  expect(reportBrowserSignals([], base)).toBe(1)
  expect(console.error).toHaveBeenCalledExactlyOnceWith(
    `${dispatching}: the reference may only decrease`,
  )
})

it('lowers the reference on request but never raises it', () => {
  writeReference({ [dispatching]: 3, [quiet]: 2 })

  expect(reportBrowserSignals([], undefined)).toBe(1)
  expect(reportBrowserSignals(['--prune-suppressions'], undefined)).toBe(0)
  expect(readReference()).toEqual({ [dispatching]: 1 })

  writeReference({})

  expect(reportBrowserSignals(['--prune-suppressions'], undefined)).toBe(1)
  expect(readReference()).toEqual({})
})

it('counts a migrated suite and rejects removing its registration', () => {
  const migrated = 'tests/quality/converted.dom.test.mts'
  const original = 'tests/quality/converted.dom.test.mjs'
  const typedQuiet = 'tests/quality/quiet.test.mts'
  const tracked = `${dispatching}\0${quiet}\0${migrated}\0${typedQuiet}\0`
  const registry = JSON.stringify({
    [migrated]: { javascriptPredecessor: original },
    [typedQuiet]: { javascriptPredecessor: 'tests/quality/quiet.test.mjs' },
    [quiet]: { javascriptPredecessor: quiet },
  })
  const source = `import { signalWindow } from ${signals}; const target: Window = window; signalWindow('blur', target)`

  writeFileSync(checkout.repository + migrated, source)
  writeFileSync(checkout.repository + typedQuiet, 'const quiet: number = 1')
  writeFileSync(checkout.repository + migrationRegistry, registry)
  checkout.git = ([action, , , , filename]) => {
    if (action === 'ls-files') return tracked

    if (action === 'ls-tree' && filename === migrationRegistry)
      return migrationRegistry

    if (action === 'show') return registry

    return ''
  }
  writeReference({ [dispatching]: 1, [migrated]: 1 })

  expect(reportBrowserSignals([], base)).toBe(0)

  writeFileSync(checkout.repository + migrationRegistry, '{}')

  expect(() => reportBrowserSignals([], base)).toThrow(
    'Missing browser signal coverage',
  )
})

it('writes only measured style for verified renames and rejects new debt', () => {
  const target = 'tests/quality/converted.test.mts'
  const original = 'tests/quality/converted.test.mjs'
  const legacy = 'tests/quality/legacy.cjs'
  const common = ' id-length'
  const added = quiet.replace('.mjs', '.mts')

  checkout.renames.set(target, original)
  checkout.renames.set(legacy.replace('.cjs', '.cts'), legacy)
  checkout.git = ([action, request]) => {
    if (action === 'ls-tree') return signalBaseline

    if (request === base + ':' + original) return 'const app = 1'

    return JSON.stringify({ [original + ' goonk/blankLines']: 1 })
  }
  writeReference({ [original + ' goonk/blankLines']: 1 })

  function inheritedRules(source: string, path: string): string[] {
    const expectedSource = source.includes('app') && path === target

    return expectedSource ? ['id-length'] : []
  }

  const settings = {
    baseline: signalBaseline,
    label: 'style',
    current: { [target + common]: 1 },
    inheritedRules,
  }
  const transfer = ['--transfer-migration-style']

  expect(() => reportCounts(settings, transfer, undefined)).toThrow(
    'QUALITY_BASE',
  )
  expect(reportCounts(settings, transfer, base)).toBe(0)
  expect(reportCounts(settings, transfer, base)).toBe(0)
  expect(readReference()).toEqual({ [target + common]: 1 })

  const introduced = {
    [target + common]: 1,
    [added + common]: 1,
    [target + ' curly']: 1,
  }

  expect(
    reportCounts({ ...settings, current: introduced }, transfer, base),
  ).toBe(1)
  expect(readReference()).toEqual({ [target + common]: 1 })

  const current = { [target + common]: 2, [added + common]: 1 }

  expect(reportCounts({ ...settings, current }, [], base)).toBe(1)
  expect(console.error).toHaveBeenCalledWith(
    target + common + ': 2 style, 1 allowed',
  )
  expect(console.error).toHaveBeenCalledWith(
    added + common + ': 1 style, 0 allowed',
  )
})
