import { fileURLToPath } from 'node:url'
import { afterEach, expect, it, vi } from 'vitest'

const originalArgv = process.argv
const originalExitCode = process.exitCode
const cliPath = fileURLToPath(new URL('./scope-reconcile.mjs', import.meta.url))
const modulePath = 'scripts/tool.mjs'
const facadeSource = 'src/browser/facade.mts'
const facadeOutput = 'generated/web/facade.mjs'
const typedProbe = 'tests/fixtures/probe.cts'
const typedPreview = 'tests/quality/.storybook/preview.tsx'
const facadeInventory = JSON.stringify({
  [typedProbe]: {
    role: 'active_test',
    owner: 'tests',
    evidence: 'typed CommonJS fixture',
  },
  [typedPreview]: {
    role: 'active_test',
    owner: 'tests',
    evidence: 'typed Storybook preview',
  },
  [facadeSource]: {
    role: 'active_source',
    control: 'facade',
    owner: 'ui',
    evidence: 'facade contract',
  },
  [facadeOutput]: {
    role: 'generated_reproducible',
    owner: 'ui',
    evidence: facadeSource,
  },
})
const historical =
  'path,extension,area,sha256,bytes,disposition\nscripts/tool.mjs,.mjs,scripts,123,1,active_tool\n'
const complete = Object.fromEntries(
  ['lines', 'statements', 'functions', 'branches'].map((metric) => [
    metric,
    { total: 1, covered: 1, pct: 100 },
  ]),
)

async function runCli(args: string[], tracked = [modulePath]): Promise<object> {
  process.argv = [process.execPath, cliPath, ...args]
  process.exitCode = undefined
  vi.resetModules()

  const files = tracked.concat(
    facadeSource,
    facadeOutput,
    typedProbe,
    typedPreview,
  )
  const git = vi.fn(() => `${files.join('\0')}\0`)
  const read = vi.fn((filename: string) => {
    if (filename.endsWith('/inventory-baseline.csv')) return historical

    if (filename.endsWith('/inventory-current.json')) return facadeInventory

    if (filename.endsWith(facadeSource) || filename.endsWith(facadeOutput)) {
      return "export { run } from './run.mjs'"
    }

    if (filename === 'fixture-coverage.json')
      return JSON.stringify({ [modulePath]: complete })

    throw new Error(`Unexpected read: ${filename}`)
  })

  vi.doMock('node:child_process', () => ({ execFileSync: git }))
  vi.doMock('node:fs', () => ({ readFileSync: read }))
  vi.doMock('./covered-modules.mts', () => ({ coveredModules: [modulePath] }))

  const output = vi.spyOn(console, 'log').mockImplementation(() => {})

  await import('./scope-reconcile.mjs')

  expect(git).toHaveBeenCalledWith(
    'git',
    ['ls-files', '-z', '*.[mc]js', '*.[jt]sx', '*.js', '*.[mc]ts', 'src/*.ts*'],
    { cwd: expect.any(String), encoding: 'utf8' } satisfies {
      cwd: unknown
      encoding: string
    },
  )
  expect(output).toHaveBeenCalledTimes(1)

  if (output.mock.calls[0] === undefined) {
    throw new Error('Scope reconciliation did not write a report')
  }

  if (typeof output.mock.calls[0][0] !== 'string') {
    throw new Error('Scope reconciliation did not write JSON text')
  }

  const report: unknown = JSON.parse(output.mock.calls[0][0])

  if (typeof report !== 'object' || report === null) {
    throw new Error('Scope reconciliation report was not an object')
  }

  return report
}

afterEach(() => {
  process.argv = originalArgv
  process.exitCode = originalExitCode
  vi.doUnmock('node:child_process')
  vi.doUnmock('node:fs')
  vi.doUnmock('./covered-modules.mts')
  vi.restoreAllMocks()
  vi.resetModules()
})

it('imports without side effects when not executed directly', async () => {
  process.argv = [process.execPath]

  const git = vi.fn()

  vi.doMock('node:child_process', () => ({ execFileSync: git }))
  await import('./scope-reconcile.mjs')

  expect(git).not.toHaveBeenCalled()
})

it.each(
  [
    ['--coverage', 'fixture-coverage.json', 'extra'],
    ['invalid'],
    ['--coverage'],
    ['--javascript-scope', 'fixture-coverage.json'],
  ].map((args) => [args]),
)('rejects invalid invocation %j', async (args) => {
  await expect(runCli(args)).rejects.toThrow(/Usage:/)
})

it('prints a successful classification report when coverage is not requested', async () => {
  const result = await runCli([])

  if (!('ok' in result) || !('coverageReportChecked' in result)) {
    throw new Error('Expected scope report fields ok and coverageReportChecked')
  }

  if (!('otherProof' in result)) {
    throw new Error('Expected scope report fields otherProof')
  }

  expect(result.ok).toBe(true)
  expect(result.coverageReportChecked).toBe(false)
  expect(result.otherProof).toContainEqual({
    path: facadeSource,
    control: 'facade',
  })
  expect(process.exitCode).toBeUndefined()
})

it('reads the supplied report and proves full coverage for a classified module', async () => {
  const result = await runCli(['--coverage', 'fixture-coverage.json'])

  if (!('ok' in result) || !('coverageReportChecked' in result)) {
    throw new Error('Expected scope report fields ok and coverageReportChecked')
  }

  expect(result.ok).toBe(true)
  expect(result.coverageReportChecked).toBe(true)
  expect(process.exitCode).toBeUndefined()
})

it('prints the unresolved inventory and sets a nonzero exit status', async () => {
  const result = await runCli([], [modulePath, 'new.mjs'])

  if (!('ok' in result) || !('absentRegistry' in result)) {
    throw new Error('Expected scope report fields ok and absentRegistry')
  }

  expect(result.ok).toBe(false)
  expect(result.absentRegistry).toEqual([
    { path: 'new.mjs', hint: 'review', selected: false },
  ])
  expect(process.exitCode).toBe(1)
})

it('prints the tracked JavaScript scope separately from coverage', async () => {
  const result = await runCli(['--javascript-scope'])

  if (!('active_tool' in result) || !('generated_reproducible' in result)) {
    throw new Error(
      'Expected scope report fields active_tool and generated_reproducible',
    )
  }

  if (!('active_source' in result) || !('active_test' in result)) {
    throw new Error(
      'Expected scope report fields active_source and active_test',
    )
  }

  expect(result.active_tool).toEqual([modulePath])
  expect(result.generated_reproducible).toEqual([facadeOutput])
  expect(result.active_source).toEqual([])
  expect(result.active_test).toEqual([])
  expect(process.exitCode).toBeUndefined()
})
