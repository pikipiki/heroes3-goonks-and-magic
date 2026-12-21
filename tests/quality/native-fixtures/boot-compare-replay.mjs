import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mergeScriptCovs } from '@bcoe/v8-coverage'
import convert from 'ast-v8-to-istanbul'
import { parseAstAsync } from 'vitest/node'
import libCoverage from 'istanbul-lib-coverage'

const [functional, routes, pageErrors, output, committed] = process.argv.slice(2)
const source = realpathSync(committed)
const code = readFileSync(source, 'utf8')
const url = pathToFileURL(source).href
const digest = value => createHash('sha256').update(value).digest('hex')
const callbacks = new Map([[2881, [593, 32]], [4767, [114, 64]], [5171, [39, 4]], [5282, [116, 8]]])
function verifyRanges(ranges, limit) {
  for (const {startOffset, endOffset, count} of ranges) {
    assert.ok(Number.isSafeInteger(count) && count >= 0)
    assert.ok(0 <= startOffset && startOffset < endOffset && endOffset <= limit)
  }
}
function loadNative(directory, expectedRun) {
  const proof = JSON.parse(readFileSync(join(directory, 'proof.json')))
  assert.equal(proof.run, expectedRun)
  assert.equal(proof.source_sha256, digest(code))
  const raw = readFileSync(join(directory, 'coverage-final.json'))
  assert.equal(proof.raw_sha256, digest(raw))
  const ranges = readFileSync(join(directory, 'target-ranges.json'))
  const scripts = JSON.parse(ranges)
  for (const script of scripts) {
    assert.ok(script.url.endsWith('/tests/quality/compare-temporary-boot.mjs'))
    script.url = url
    for (const entry of script.functions) verifyRanges(entry.ranges, code.length)
  }
  return { scripts, archive: { ...Object.values(JSON.parse(raw))[0], path: source }, sha256: digest(ranges) }
}
async function coverage(scripts) {
  const functions = mergeScriptCovs(structuredClone(scripts)).functions
  const report = await convert({
    code, ast: await parseAstAsync(code), coverage: { functions, url }, wrapperLength: 0,
  })
  return JSON.parse(JSON.stringify(report))[source]
}
const native = loadNative(functional, '50892598302')
assert.deepEqual(await coverage(native.scripts), native.archive)
const extra = loadNative(routes, '50894557898')
assert.deepEqual(await coverage(extra.scripts), extra.archive)
const errors = loadNative(pageErrors, process.env.GITHUB_RUN_ID)
assert.deepEqual(await coverage(errors.scripts), errors.archive)
const nativeScripts = [...native.scripts, ...extra.scripts, ...errors.scripts]
const baseline = await coverage(nativeScripts)

const browser = join(functional, 'browser-coverage')
const witnesses = []
const seen = new Map()
const projected = []
for (const name of readdirSync(browser).filter(entry => /^chromium-.*\.json$/.test(entry)).sort()) {
  const input = readFileSync(join(browser, name))
  const entries = JSON.parse(input)
  const offsets = []
  for (const [start, [length]] of callbacks) {
    const callback = code.slice(start, start + length)
    assert.equal(code.indexOf(callback), code.lastIndexOf(callback))
    const hits = entries.filter(entry => entry.source === callback)
    assert.ok(hits.length <= 1)
    if (!hits.length) continue
    const { functions } = hits[0]
    assert.equal(functions.length, 2)
    for (const { ranges } of functions) {
      verifyRanges(ranges, length)
      assert.equal(ranges[0].startOffset, 0)
      assert.equal(ranges[0].endOffset, length)
    }
    const invoked = functions[1]
    assert.ok(invoked.ranges[0].count > 0)
    projected.push({ scriptId: '0', url, functions: [{
      ...invoked,
      ranges: invoked.ranges.map(({startOffset, endOffset, count}) => ({
        startOffset: start + startOffset, endOffset: start + endOffset, count,
      })),
    }] })
    offsets.push(start)
    seen.set(start, (seen.get(start) ?? 0) + 1)
  }
  assert.ok(offsets.length > 0)
  witnesses.push({name, sha256: digest(input), offsets})
}
assert.equal(witnesses.length, 64)
for (const [start, [, calls]] of callbacks) assert.equal(seen.get(start), calls)
const combined = await coverage([...nativeScripts, ...projected])
for (const key of ['statementMap', 'fnMap', 'branchMap']) {
  assert.deepEqual(combined[key], baseline[key])
}
for (const [key, map] of [['s', 'statementMap'], ['f', 'fnMap'], ['b', 'branchMap']]) {
  for (const id of Object.keys(baseline[key])) {
    const position = baseline[map][id].loc?.start ?? baseline[map][id].start
    const lines = code.split('\n')
    const offset = lines.slice(0, position.line - 1).reduce((sum, line) => sum + line.length + 1, position.column)
    const callback = [...callbacks].some(([start, [length]]) => start <= offset && offset < start + length)
    if (!callback) assert.deepEqual(combined[key][id], baseline[key][id])
  }
}
const report = { [source]: combined }
const summary = libCoverage.createCoverageMap(report).fileCoverageFor(source).toSummary().toJSON()
const raw = JSON.stringify(report)
console.log(JSON.stringify(summary))
writeFileSync(join(output, 'coverage-final.json'), raw)
writeFileSync(join(output, 'proof.json'), JSON.stringify({
  revision: process.env.GITHUB_SHA, run: process.env.GITHUB_RUN_ID, source_sha256: digest(code),
  raw_sha256: digest(raw), path: 'tests/quality/compare-temporary-boot.mjs', summary,
  nativeInput: { run: '50892598302', sha256: native.sha256 }, browserInputs: witnesses,
  routeInput: { run: '50894557898', sha256: extra.sha256 },
  errorInput: { run: process.env.GITHUB_RUN_ID, sha256: errors.sha256 }, gate_closed: false,
}))
assert.ok(Object.values(summary).every(({total, covered}) => total === covered))
