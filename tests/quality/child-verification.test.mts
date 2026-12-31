import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  symlinkSync,
  unlinkSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { afterAll, describe, expect, test, vi } from 'vitest'

import { recordLintCapture } from './child-lint-capture.mts'

const QUALITY = fileURLToPath(new URL('.', import.meta.url))
const TOOLS = join(
  QUALITY,
  '../../tools/migration-harness/child-coverage-merge',
)
const MODULES = join(TOOLS, 'node_modules')
const PACKAGES = realpathSync(join(QUALITY, 'node_modules'))
const LOCAL = !existsSync(MODULES)
const SCRATCH = mkdtempSync(join(realpathSync(tmpdir()), 'coverage-tools-'))
const AUDIT = join(QUALITY, 'fixtures/storybook-78cfe6e1.txt')

if (LOCAL) {
  symlinkSync(PACKAGES, MODULES, 'dir')
}

afterAll(() => {
  rmSync(SCRATCH, { recursive: true, force: true })

  if (LOCAL) {
    unlinkSync(MODULES)
  }
})

vi.mock('node:test', async () => {
  const { beforeAll, test } = await import('vitest')

  return { before: beforeAll, test }
})

const RULES = 'rule-recompose.mjs'
const MERGER = 'merge-actual-cli.mjs'
const RAW_REPORT = 'coverage-final.json'
const REVISION_FILE = 'qualification-sha.txt'
const BINDING = 'source-binding.json'
const PROOF = 'recomposition-proof.json'
const FIRST = 'tests/quality/check-format.mjs'
const SECOND = 'tests/quality/coverage-inventory.mjs'

async function invoke(script: string, ...parameters: string[]): Promise<void> {
  const launch = process.argv
  const report = vi.spyOn(console, 'log').mockReturnValue(undefined)

  try {
    process.argv = [process.execPath, join(TOOLS, script), ...parameters]
    vi.resetModules()
    await import(pathToFileURL(join(TOOLS, script)).href)

    expect(report).toHaveBeenCalledOnce()
  } finally {
    process.argv = launch
    report.mockRestore()
  }
}

async function bind(
  directory: string,
  kind: string,
  source: string,
): Promise<void> {
  const destination = join(directory, 'bound-' + kind)
  const before = join(directory, kind + '-before.json')
  const files = [RAW_REPORT, REVISION_FILE]
  const extra: string[] = []

  if (kind === 'global') {
    files.push(
      PROOF,
      'coverage-summary.json',
      'lcov.info',
      'unqualified-files.json',
    )
    extra.push(join(destination, PROOF))
  }

  mkdirSync(destination)

  for (const file of files) {
    copyFileSync(join(source, file), join(destination, file))
  }

  const binding = join(destination, BINDING)

  await invoke(
    RULES,
    'bind',
    join(directory, 'repo'),
    before,
    join(destination, RAW_REPORT),
    join(destination, REVISION_FILE),
    binding,
    ...extra,
  )

  expect(readFileSync(binding)).toEqual(readFileSync(join(source, BINDING)))
}

function ruleTests(directory: string): void {
  test('binds lint aliases, validator dependencies and ignored copies to real V8 captures', async () => {
    const parameters = recordLintCapture(directory, PACKAGES)

    await invoke(MERGER, ...parameters)

    const result = join(directory, 'lint-report.manifest.json')

    expect(readFileSync(result, 'utf8')).toContain('ignoredAnonymousScripts')
  })

  const root = join(directory, 'repo')
  const merged = join(directory, 'global-cli-recomposed')
  const isolated = join(directory, 'isolated')

  test('binds the candidate and isolated reports to the same committed bytes', async () => {
    const revision = readFileSync(join(merged, REVISION_FILE), 'utf8').trim()
    const snapshot = join(directory, 'in-process.json')

    await invoke(RULES, 'snapshot', root, revision, snapshot)
    await bind(directory, 'rule', isolated)
    await bind(directory, 'global', merged)

    expect(readFileSync(snapshot)).toEqual(
      readFileSync(join(directory, 'rule-before.json')),
    )
  })

  test('reproduces the native rule report exactly', async () => {
    const result = join(directory, 'in-process-rules')

    await invoke(RULES, 'recompose', root, merged, isolated, result)

    expect(readFileSync(join(result, RAW_REPORT))).toEqual(
      readFileSync(join(directory, 'cli-rule-recomposed', RAW_REPORT)),
    )
    await expect(invoke(RULES, 'unknown-mode')).rejects.toThrow(
      'usage: rule-recompose',
    )
  })
}

function globalTests(directory: string): void {
  test('matches the native CLI output on the same captured processes', async () => {
    const result = join(directory, 'in-process-child')
    const unit = join(directory, 'unit', RAW_REPORT)
    const capture = join(directory, 'actual-cohort-capture')

    await invoke(
      MERGER,
      join(directory, 'src'),
      unit,
      capture,
      result,
      FIRST,
      SECOND,
    )

    expect(readFileSync(join(result, RAW_REPORT))).toEqual(
      readFileSync(join(directory, 'actual-cohort-merged', RAW_REPORT)),
    )
    await expect(invoke(MERGER)).rejects.toThrow('usage: node merge-actual-cli')
  })
}

async function registerSuite(name: string): Promise<string> {
  const directory = join(SCRATCH, name)
  const suite = name + '.test.mjs'

  mkdirSync(directory)
  symlinkSync(PACKAGES, join(directory, 'node_modules'), 'dir')

  for (const file of readdirSync(TOOLS)) {
    if (file.endsWith('.mjs') && !file.endsWith('.test.mjs')) {
      symlinkSync(join(TOOLS, file), join(directory, file))
    }
  }

  copyFileSync(join(TOOLS, suite), join(directory, suite))
  await import(pathToFileURL(join(directory, suite)).href)

  const fixture = readdirSync(directory).find((file) =>
    file.startsWith('fixture-'),
  )

  if (!fixture) {
    throw new Error('Missing native suite fixture')
  }

  return join(directory, fixture)
}

describe('child captures', async () => {
  await registerSuite('child-merge')
})

describe('global CLI', async () => {
  globalTests(await registerSuite('global-cli-merge'))
})

describe('reconciliation', async () => {
  vi.stubEnv('AUDITED_CONFIG', AUDIT)

  try {
    ruleTests(await registerSuite('rule-recompose'))
  } finally {
    vi.unstubAllEnvs()
  }
})
