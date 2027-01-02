import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mergeScriptCovs } from '@bcoe/v8-coverage'
import convert from 'ast-v8-to-istanbul'
import { parseAstAsync } from 'vitest/node'
import libCoverage from 'istanbul-lib-coverage'
import { required } from '../../../src/browser/required-value.mts'
import {
  readProof,
  readScripts,
  readBrowser,
  readReport,
} from './storybook-evidence.mts'
import type {
  CoverageScripts,
  HashInput,
} from './storybook-compare-replay.types.mts'
const [nodeArtifact, browserArtifact, proofDir, committed, target] =
  process.argv.slice(2)
if (nodeArtifact === undefined) {
  throw new Error('Missing nodeArtifact')
}

if (browserArtifact === undefined) {
  throw new Error('Missing browserArtifact')
}

if (proofDir === undefined) {
  throw new Error('Missing proofDir')
}

if (committed === undefined) {
  throw new Error('Missing committed')
}

if (target === undefined) {
  throw new Error('Missing target')
}

const source = realpathSync(committed),
  code = readFileSync(source, 'utf8'),
  url = pathToFileURL(source).href
assert.equal(code, readFileSync(committed, 'utf8'))

const hash = (bytes: HashInput): string =>
  createHash('sha256').update(bytes).digest('hex')

const upstream = readProof(
  readFileSync(join(nodeArtifact, 'proof.json'), 'utf8'),
)
assert.equal(upstream.run, '50883689693')
assert.equal(upstream.revision, 'df8b39fc37ba11434f5e7e08e652c844d1e05ce6')
assert.equal(upstream.source_sha256, hash(code))
const baseline = readFileSync(join(nodeArtifact, 'coverage-final.json'))
assert.equal(upstream.raw_sha256, hash(baseline))
const nativeRanges = readFileSync(join(nodeArtifact, 'target-ranges.json'))
const scripts = readScripts(nativeRanges)
assert.ok(scripts.length >= 2)
for (const script of scripts) {
  assert.ok(script.url.endsWith('/tests/quality/compare-storybook.mjs'))
  script.url = url
  for (const { ranges } of script.functions) {
    for (const { startOffset, endOffset, count } of ranges) {
      assert.ok(Number.isSafeInteger(count) && count >= 0)
      assert.ok(
        0 <= startOffset && startOffset < endOffset && endOffset <= code.length,
      )
    }
  }
}

assert.match(
  readFileSync(join(browserArtifact, 'contracts.log'), 'utf8'),
  /Comparator CLI verified/,
)
const browserDirectory = join(browserArtifact, 'browser-coverage')
const browserFunctions: CoverageScripts = []
const browserInputs = []
const callback =
  'async () => {\n    await document.fonts.ready\n    await Promise.all([...document.images].map((image) => image.decode()))\n  }'
const start = code.indexOf(callback)
assert.ok(start >= 0)
assert.equal(start, code.lastIndexOf(callback))
const nested = '(image) => image.decode()'
const nestedStart = callback.indexOf(nested)
assert.ok(nestedStart > 0)
for (const name of readdirSync(browserDirectory)
  .filter((entry) => /^chromium-.*[.]json$/.test(entry))
  .sort()) {
  const bytes = readFileSync(join(browserDirectory, name))
  const entries = readBrowser(bytes).filter(
    (entry) => entry.source === callback,
  )
  assert.equal(entries.length, 1)
  const { functions } = required(entries[0], 'browser script')
  const callbackRanges = functions.filter(
    ({ ranges }) =>
      ranges[0].startOffset === 0 && ranges[0].endOffset === callback.length,
  )
  assert.equal(callbackRanges.length, 2)
  assert.deepEqual(callbackRanges[0], callbackRanges[1])
  const imageRanges = functions.filter(
    ({ ranges }) =>
      ranges[0].startOffset === nestedStart &&
      ranges[0].endOffset === nestedStart + nested.length,
  )
  assert.equal(imageRanges.length, 1)
  assert.equal(functions.length, 3)
  const projected = [
    required(callbackRanges[0], 'callback'),
    required(imageRanges[0], 'image'),
  ].map((entry) => ({
    ...entry,
    ranges: entry.ranges.map(({ startOffset, endOffset, count }) => {
      assert.ok(Number.isSafeInteger(count) && count > 0)
      assert.ok(
        0 <= startOffset &&
          startOffset < endOffset &&
          endOffset <= callback.length,
      )

      return {
        startOffset: start + startOffset,
        endOffset: start + endOffset,
        count,
      }
    }),
  }))
  browserFunctions.push({ scriptId: '0', url, functions: projected })
  browserInputs.push({
    name,
    sha256: hash(bytes),
    callbackStart: start,
    callbackEnd: start + callback.length,
  })
}

assert.equal(browserInputs.length, 8)

const coverage: (
  entries: Parameters<typeof mergeScriptCovs>[0],
) => ReturnType<typeof convert> = async (entries): ReturnType<typeof convert> =>
  convert({
    code,
    ast: await parseAstAsync(code),
    coverage: {
      functions: required(
        mergeScriptCovs(structuredClone(entries)),
        'merged script',
      ).functions,
      url,
    },
    wrapperLength: 0,
  })

const nativeOnly = required(
  readReport(JSON.stringify(await coverage(scripts)))[source],
  'native coverage',
)
const report = readReport(
  JSON.stringify(await coverage([...scripts, ...browserFunctions])),
)
const combined = required(report[source], 'combined coverage')
const archived = Object.values(readReport(baseline))
assert.equal(archived.length, 1)
assert.deepEqual(nativeOnly, { ...archived[0], path: source })
for (const key of ['statementMap', 'fnMap', 'branchMap'] satisfies (
  'statementMap' | 'fnMap' | 'branchMap'
)[])
  assert.deepEqual(combined[key], nativeOnly[key])

for (const [index, count] of Object.entries(nativeOnly.s)) {
  const line = required(nativeOnly.statementMap[index], 'statement').start.line
  if (line < 102 || line > 105) assert.equal(combined.s[index], count)
}

for (const [index, count] of Object.entries(nativeOnly.f)) {
  const line = required(nativeOnly.fnMap[index], 'function').loc.start.line
  if (line < 102 || line > 105) assert.equal(combined.f[index], count)
}

assert.deepEqual(combined.b, nativeOnly.b)
writeFileSync(
  join(proofDir, 'browser-projection.json'),
  JSON.stringify(browserInputs),
)
assert.deepEqual(Object.keys(report), [source])
const data = required(report[source], 'coverage counters')
const summary = libCoverage
  .createCoverageMap(report)
  .fileCoverageFor(source)
  .toSummary()
  .toJSON()
assert.ok(
  [
    ...Object.values(data.s),
    ...Object.values(data.f),
    ...Object.values(data.b).flat(),
  ].every((count) => Number.isSafeInteger(count) && count >= 0),
)
console.log(JSON.stringify(summary))
const raw = JSON.stringify(report)
writeFileSync(join(proofDir, 'coverage-final.json'), raw)
writeFileSync(
  join(proofDir, 'proof.json'),
  JSON.stringify({
    revision: process.env.GITHUB_SHA,
    run: process.env.GITHUB_RUN_ID,
    path: 'tests/quality/' + target,
    source_sha256: hash(code),
    raw_sha256: hash(raw),
    summary,
    nodeInput: { run: 50883689693, sha256: hash(nativeRanges) },
    browserInput: { run: 50884698433, files: browserInputs },
    gate_closed: false,
  }),
)
assert.ok(
  Object.values(summary).every(({ total, covered }) => total === covered),
)
