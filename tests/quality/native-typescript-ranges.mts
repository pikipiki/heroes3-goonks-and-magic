import assert from 'node:assert/strict'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

import convert from 'ast-v8-to-istanbul'
import { parseAstAsync } from 'vitest/node'
import { z } from 'zod'

import type { CoverageMap } from 'istanbul-lib-coverage'

const V8_REPORT = /^coverage-\d+-\d+-\d+\.json$/u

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

function checkRanges(
  entry: z.infer<typeof REPORT>['result'][number],
  sourceLength: number,
): void {
  const entryRange = entry.functions[0]?.ranges[0]

  assert.ok(entryRange)
  assert.equal(entryRange.startOffset, 0)
  assert.equal(entryRange.endOffset, sourceLength)
  assert.ok(entryRange.count > 0)
  for (const fragment of entry.functions) {
    for (const range of fragment.ranges) {
      assert.ok(range.startOffset < range.endOffset)
      assert.ok(range.endOffset <= sourceLength)
    }
  }
}

export async function mergeNativeTypeScript(
  measured: CoverageMap,
  canonicalTarget: string,
  sourceUrl: string,
  rawCoverage: string,
): Promise<void> {
  const source = readFileSync(canonicalTarget, 'utf8')
  const code = stripTypeScriptTypes(source, { sourceUrl })
  const moduleAst = await parseAstAsync(code)
  const canonicalUrl = pathToFileURL(canonicalTarget).href

  for (const filename of readdirSync(rawCoverage)) {
    assert.match(filename, V8_REPORT)

    const report = REPORT.parse(readJson(join(rawCoverage, filename)))
    const observed = report.result.filter((entry) => entry.url === sourceUrl)

    assert.ok(observed.length <= 1)
    for (const entry of observed) {
      assert.equal(report['source-map-cache']?.[sourceUrl], undefined)
      checkRanges(entry, code.length)
      measured.merge(
        await convert({
          code,
          ast: moduleAst,
          coverage: { ...entry, url: canonicalUrl },
          wrapperLength: 0,
        }),
      )
    }
  }
}

export function writeFullNativeCoverage(
  measured: CoverageMap,
  target: string,
  reportFile: string,
): void {
  assert.deepEqual(measured.files(), [target])

  const file = measured.fileCoverageFor(target)
  const { lines, functions, statements, branches } = file.toSummary().toJSON()
  for (const metric of [lines, functions, statements, branches]) {
    assert.ok(metric.total > 0)
    assert.equal(metric.covered, metric.total)
  }

  writeFileSync(reportFile, JSON.stringify({ [target]: file.toJSON() }), {
    flag: 'wx',
  })
}
