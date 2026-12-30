import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

import convert from 'ast-v8-to-istanbul'
import coverage from 'istanbul-lib-coverage'
import { parseAstAsync } from 'vitest/node'
import { z } from 'zod'

const RETRY = 'work/browser-tests/retry-browser-crash.mts'
const REQUIRED = 'src/browser/required-value.mts'
const PROBE = 'tests/quality/native-fixtures/retry-browser-cli-probe.mts'
const V8_REPORT = /^coverage-\d+-\d+-\d+\.json$/u
const ROOT = process.cwd()
const [destination, reportFile] = process.argv.slice(2)
const revision = process.env['GITHUB_SHA']
const validPaths = destination && reportFile

const OFFSET = z.number().int().nonnegative()
const REPORT = z.object({
  result: z.array(
    z.object({
      url: z.string(),
      scriptId: z.string(),
      functions: z
        .array(
          z.object({
            functionName: z.string(),
            isBlockCoverage: z.boolean(),
            ranges: z
              .array(
                z.object({
                  startOffset: OFFSET,
                  endOffset: OFFSET,
                  count: OFFSET,
                }),
              )
              .nonempty(),
          }),
        )
        .nonempty(),
    }),
  ),
  'source-map-cache': z.record(z.string(), z.unknown()).optional(),
})

function readJson(filename: string): unknown {
  return JSON.parse(readFileSync(filename, 'utf8'))
}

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

async function measure(
  fixture: string,
  rawCoverage: string,
): Promise<coverage.CoverageMap> {
  const target = join(fixture, RETRY)
  const sourceUrl = pathToFileURL(target).href
  const bytes = source(RETRY)

  assert.deepEqual(readFileSync(target), bytes)

  const code = stripTypeScriptTypes(bytes.toString('utf8'), { sourceUrl })
  const moduleAst = await parseAstAsync(code)
  const measured = coverage.createCoverageMap()
  for (const filename of readdirSync(rawCoverage)) {
    assert.match(filename, V8_REPORT)

    const report = REPORT.parse(readJson(join(rawCoverage, filename)))
    const observed = report.result.filter((entry) => entry.url === sourceUrl)

    assert.ok(observed.length <= 1)
    for (const entry of observed) {
      assert.equal(report['source-map-cache']?.[sourceUrl], undefined)
      const entryRange = entry.functions[0]?.ranges[0]

      assert.ok(entryRange)
      assert.equal(entryRange.startOffset, 0)
      assert.equal(entryRange.endOffset, code.length)
      assert.ok(entryRange.count > 0)
      for (const fragment of entry.functions) {
        for (const range of fragment.ranges) {
          assert.ok(range.startOffset < range.endOffset)
          assert.ok(range.endOffset <= code.length)
        }
      }

      measured.merge(
        await convert({
          code,
          ast: moduleAst,
          coverage: entry,
          wrapperLength: 0,
        }),
      )
    }
  }

  assert.deepEqual(measured.files(), [target])

  return measured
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

const measured = await measure(fixture, rawCoverage)
const file = measured.fileCoverageFor(join(fixture, RETRY))
const { lines, functions, statements, branches } = file.toSummary().toJSON()
for (const metric of [lines, functions, statements, branches]) {
  assert.ok(metric.total > 0)
  assert.equal(metric.covered, metric.total)
}

const canonicalTarget = join(ROOT, RETRY)
const result = { ...file.toJSON(), path: canonicalTarget }

writeFileSync(reportFile, JSON.stringify({ [canonicalTarget]: result }), {
  flag: 'wx',
})
