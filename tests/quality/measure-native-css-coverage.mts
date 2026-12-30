import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { isAbsolute, join, relative } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import coverage from 'istanbul-lib-coverage'
import { z } from 'zod'

import {
  mergeNativeTypeScript,
  writeFullNativeCoverage,
} from './native-typescript-ranges.mts'

const TARGET = 'tests/quality/check-dom-css.mts'
const INVOCATION = /^invocation-[a-zA-Z0-9_-]+$/u
const ROOT = process.cwd()
const COPIES = z.object({
  version: z.literal(1),
  files: z.array(
    z.object({
      projectPath: z.string(),
      fixtureUrl: z.string(),
      sha256: z.string().regex(/^[0-9a-f]{64}$/u),
      snapshotPath: z.string(),
    }),
  ),
})

function readJson(filename: string): unknown {
  return JSON.parse(readFileSync(filename, 'utf8'))
}

const [directory, reportFile] = process.argv.slice(2)
const revision = process.env['GITHUB_SHA']
if (!directory || !reportFile) {
  throw new Error('Expected the CSS CLI captures and coverage report path')
}

const measured = coverage.createCoverageMap()
const canonicalTarget = join(ROOT, TARGET)
const source = readFileSync(canonicalTarget)
if (revision) {
  const committed = execFileSync('git', ['show', revision + ':' + TARGET], {
    cwd: ROOT,
  })

  assert.deepEqual(source, committed)
}

for (const name of readdirSync(directory)) {
  assert.match(name, INVOCATION)

  const invocation = join(directory, name)
  const { files } = COPIES.parse(readJson(join(invocation, 'source-map.json')))
  const matches = files.filter(({ projectPath }) => projectPath === TARGET)

  assert.ok(matches.length <= 1)

  const [copy] = matches
  if (!copy) {
    continue
  }

  assert.equal(copy.snapshotPath, 'sources/' + TARGET)

  const captured = fileURLToPath(copy.fixtureUrl)
  const location = relative(ROOT, captured)
  const external = location.startsWith('..') || isAbsolute(location)

  assert.ok(external)
  assert.ok(captured.endsWith('/' + TARGET))
  assert.equal(pathToFileURL(captured).href, copy.fixtureUrl)

  const snapshot = readFileSync(join(invocation, copy.snapshotPath))

  assert.deepEqual(snapshot, source)
  assert.equal(createHash('sha256').update(snapshot).digest('hex'), copy.sha256)
  await mergeNativeTypeScript(
    measured,
    canonicalTarget,
    copy.fixtureUrl,
    join(invocation, 'raw'),
  )
}

writeFullNativeCoverage(measured, canonicalTarget, reportFile)
