import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import coverage from 'istanbul-lib-coverage'

import {
  mergeNativeTypeScript,
  writeFullNativeCoverage,
} from './native-typescript-ranges.mts'

const RETRY = 'work/browser-tests/retry-browser-crash.mts'
const REQUIRED = 'src/browser/required-value.mts'
const PROBE = 'tests/quality/native-fixtures/retry-browser-cli-probe.mts'
const ROOT = process.cwd()
const [destination, reportFile] = process.argv.slice(2)
const revision = process.env['GITHUB_SHA']
const validPaths = destination && reportFile

function source(path: string): Buffer {
  const content = readFileSync(join(ROOT, path))
  if (revision) {
    const committed = execFileSync('git', ['show', revision + ':' + path], {
      cwd: ROOT,
    })

    assert.deepEqual(content, committed)
  }

  return content
}

if (!validPaths) {
  throw new Error('Expected a new fixture directory and coverage report path')
}

const fixture = resolve(destination)
const rawCoverage = join(fixture, 'raw')

mkdirSync(fixture)
mkdirSync(rawCoverage)
for (const path of [RETRY, REQUIRED, PROBE]) {
  const target = join(fixture, path)

  mkdirSync(dirname(target), { recursive: true })
  writeFileSync(target, source(path), { flag: 'wx' })
}

execFileSync(process.execPath, [join(fixture, PROBE)], {
  cwd: fixture,
  env: { ...process.env, NODE_OPTIONS: '', NODE_V8_COVERAGE: rawCoverage },
  stdio: 'inherit',
})

const measured = coverage.createCoverageMap()
const canonicalTarget = join(ROOT, RETRY)
const copiedTarget = join(fixture, RETRY)

assert.deepEqual(readFileSync(copiedTarget), source(RETRY))
await mergeNativeTypeScript(
  measured,
  canonicalTarget,
  pathToFileURL(copiedTarget).href,
  rawCoverage,
)
writeFullNativeCoverage(measured, canonicalTarget, reportFile)
