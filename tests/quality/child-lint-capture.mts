import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  copyFileSync,
  cpSync,
  mkdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { expect } from 'vitest'

const STAGED = 'tests/quality/check-staged-lint.mjs'
const GIT_QUALITY = 'tests/quality/git-quality.mjs'
const CONFIG = 'tests/quality/eslint.config.mjs'
const CONTRACT = 'tests/quality/native-fixtures/git-quality-contract.mjs'
const TARGETS = [STAGED, GIT_QUALITY]
const PACKAGES = [
  'ajv',
  'fast-deep-equal',
  'fast-json-stable-stringify',
  'json-schema-traverse',
  'uri-js',
  'punycode',
]
const UNIT = `import { expect, test } from 'vitest'
import { choose as lint } from './${STAGED}'
import { choose as check } from './${GIT_QUALITY}'

test('accepts both commands', () => {
  expect(lint('yes')).toBe('accepted')
  expect(check('yes')).toBe('accepted')
})
`
const VALIDATION = `import Ajv from 'ajv'
const check = new Ajv().compile({ type: 'string' })
if (!check('accepted') || check(1)) throw new Error('Invalid validator result')
`

function snapshot(
  directory: string,
  source: string,
  snapshotPath: string,
): string {
  const destination = join(directory, snapshotPath)

  mkdirSync(dirname(destination), { recursive: true })
  copyFileSync(source, destination)

  return createHash('sha256').update(readFileSync(destination)).digest('hex')
}

function capture(root: string, directory: string): void {
  const copy = join(directory, 'copy')
  const files = [STAGED, GIT_QUALITY, CONFIG, CONTRACT].map((projectPath) => {
    const source = join(root, projectPath)
    const snapshotPath = 'sources/' + projectPath
    const sha256 = snapshot(directory, source, snapshotPath)
    const fixtureUrl = pathToFileURL(join(copy, projectPath)).href

    expect(snapshot(copy, source, projectPath)).toBe(sha256)

    return { projectPath, fixtureUrl, sha256, snapshotPath }
  })
  const dependencies = join(root, 'tests/quality/node_modules')
  const validator = join(copy, 'validator.mts')
  const snapshotPath = 'ignored/validator.mts'

  symlinkSync(dependencies, join(copy, 'node_modules'), 'dir')
  writeFileSync(validator, VALIDATION)

  const sha256 = snapshot(directory, validator, snapshotPath)
  const fixtureUrl = pathToFileURL(validator).href
  const ignored = [{ fixtureUrl, sha256, snapshotPath }]
  const mapping = { version: 1, files, ignored }
  const NODE_V8_COVERAGE = join(directory, 'raw')
  const environment = { ...process.env, NODE_V8_COVERAGE }
  const config = pathToFileURL(join(copy, CONFIG)).href + '?mtime=1'

  writeFileSync(join(directory, 'source-map.json'), JSON.stringify(mapping))
  const argumentsList = [
    '--import',
    validator,
    '--import',
    config,
    '--import',
    join(copy, CONTRACT),
    '--import',
    join(copy, GIT_QUALITY),
    join(copy, STAGED),
    'no',
  ]
  const result = execFileSync(process.execPath, argumentsList, {
    env: environment,
    encoding: 'utf8',
  })

  expect(result.trim()).toBe('rejected')
  rmSync(validator)
}

export function recordLintCapture(
  directory: string,
  packages: string,
): string[] {
  const root = join(directory, 'lint')
  const modules = join(root, 'tests/quality/node_modules')
  const source = join(directory, 'repo', STAGED)
  const captures = join(directory, 'lint-captures')
  const unit = join(directory, 'lint-unit')
  const destination = join(directory, 'lint-report')

  for (const file of [STAGED, GIT_QUALITY, CONFIG, CONTRACT]) {
    snapshot(root, source, file)
  }

  for (const name of PACKAGES) {
    cpSync(join(packages, name), join(modules, name), { recursive: true })
  }

  symlinkSync(packages, join(root, 'node_modules'), 'dir')
  writeFileSync(join(root, 'unit.test.mts'), UNIT)
  const vitest = join(packages, 'vitest/vitest.mjs')
  const includes = TARGETS.map((file) => '--coverage.include=' + file)
  const argumentsList = [
    vitest,
    'run',
    'unit.test.mts',
    '--coverage',
    ...includes,
    '--coverage.reporter=json',
    '--coverage.reportsDirectory=' + unit,
    '--maxWorkers=1',
  ]

  execFileSync(process.execPath, argumentsList, { cwd: root })
  capture(root, join(captures, 'invocation-lint'))

  return [
    root,
    join(unit, 'coverage-final.json'),
    captures,
    destination,
    ...TARGETS,
  ]
}
