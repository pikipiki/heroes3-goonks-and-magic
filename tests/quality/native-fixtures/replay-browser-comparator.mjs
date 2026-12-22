import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  existsSync,
  readFileSync,
  readdirSync,
  writeFileSync,
  realpathSync,
} from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mergeScriptCovs } from '@bcoe/v8-coverage'
import convert from 'ast-v8-to-istanbul'
import { parseAstAsync } from 'vitest/node'
import libCoverage from 'istanbul-lib-coverage'

const [input, output, committed, ...additional] = process.argv.slice(2)
const source = realpathSync(committed)
const code = readFileSync(source, 'utf8')
const url = pathToFileURL(source).href
const digest = (value) => createHash('sha256').update(value).digest('hex')
const callbacks = new Map()
const browserSpans = new Map()
function trackFunctions(node) {
  if (node?.type?.endsWith('FunctionExpression')) {
    const callback = code.slice(node.start, node.end)
    const entries = callbacks.get(callback) ?? []
    callbacks.set(callback, [...entries, { start: node.start, end: node.end }])
  }
  for (const property of Object.values(node)) {
    if (Array.isArray(property)) {
      for (const entry of property) if (entry?.type) trackFunctions(entry)
    } else if (property?.type) trackFunctions(property)
  }
}
trackFunctions(await parseAstAsync(code))

function verifyRanges(ranges, limit) {
  for (const { startOffset, endOffset, count } of ranges) {
    assert.ok(Number.isSafeInteger(count) && count >= 0)
    assert.ok(0 <= startOffset && startOffset < endOffset && endOffset <= limit)
  }
}

function loadNative(directory) {
  const proof = JSON.parse(readFileSync(join(directory, 'proof.json')))
  assert.equal(proof.source_sha256, digest(code))
  const raw = readFileSync(join(directory, 'coverage-final.json'))
  assert.equal(proof.raw_sha256, digest(raw))
  const ranges = readFileSync(join(directory, 'target-ranges.json'))
  const scripts = JSON.parse(ranges)
  for (const script of scripts) {
    assert.ok(script.url.endsWith('/' + proof.path))
    script.url = url
    for (const entry of script.functions)
      verifyRanges(entry.ranges, code.length)
  }
  return {
    scripts,
    archive: { ...Object.values(JSON.parse(raw))[0], path: source },
    sha256: digest(ranges),
    proof,
  }
}

async function coverage(scripts) {
  const functions = mergeScriptCovs(structuredClone(scripts)).functions
  const report = await convert({
    code,
    ast: await parseAstAsync(code),
    coverage: { functions, url },
    wrapperLength: 0,
  })
  return JSON.parse(JSON.stringify(report))[source]
}

function project(entry) {
  const { source: browserSource, functions } = entry
  const matches = callbacks.get(browserSource)
  if (!matches) {
    const candidateRoots = functions.slice(1).flatMap((entry) => {
      const root = entry.ranges[0]
      const text = browserSource.slice(root.startOffset, root.endOffset)
      const found = callbacks.get(text)
      if (!found || found.length !== 1 || !root.count) return []
      verifyRanges(entry.ranges, browserSource.length)
      return [{ entry, root, position: found[0] }]
    })
    if (!candidateRoots.length) return
    const independent = candidateRoots.filter(
      ({ root }) =>
        !candidateRoots.some(
          ({ root: outer }) =>
            outer !== root &&
            outer.startOffset <= root.startOffset &&
            root.endOffset <= outer.endOffset,
        ),
    )
    return {
      scriptId: '0',
      url,
      functions: independent.flatMap(({ root, position }) => {
        browserSpans.set(position.start, position.end)
        return functions
          .slice(1)
          .filter(
            ({ ranges }) =>
              root.startOffset <= ranges[0].startOffset &&
              ranges[0].endOffset <= root.endOffset,
          )
          .map(({ ranges, ...entry }) => ({
            ...entry,
            ranges: ranges.map(({ startOffset, endOffset, count }) => ({
              startOffset: position.start + startOffset - root.startOffset,
              endOffset: position.start + endOffset - root.startOffset,
              count,
            })),
          }))
      }),
    }
  }
  if (matches.length !== 1) {
    repeated.set(
      browserSource,
      matches.map(({ start }) => start),
    )
    return
  }
  const [{ start, end }] = matches
  for (const range of functions)
    verifyRanges(range.ranges, browserSource.length)
  const [script, invoked, ...nested] = functions
  if (!invoked || invoked.ranges[0].count === 0) return
  for (const wrapper of [script, invoked]) {
    assert.equal(wrapper.ranges[0].startOffset, 0)
    assert.equal(wrapper.ranges[0].endOffset, browserSource.length)
  }
  browserSpans.set(start, end)
  return {
    scriptId: '0',
    url,
    functions: [invoked, ...nested].map(({ ranges, ...entry }) => ({
      ...entry,
      ranges: ranges.map(({ startOffset, endOffset, count }) => ({
        startOffset: start + startOffset,
        endOffset: start + endOffset,
        count,
      })),
    })),
  }
}

const nativeRuns = []
for (const path of [input, ...additional]) {
  const native = loadNative(path)
  assert.deepEqual(await coverage(native.scripts), native.archive)
  nativeRuns.push(native)
}
const nativeScripts = nativeRuns.flatMap(({ scripts }) => scripts)
const baseline = await coverage(nativeScripts)
const witnesses = []
const projected = []
const repeated = new Map()
for (const [index, directory] of [input, ...additional].entries()) {
  const browser = join(directory, 'browser-coverage')
  if (!existsSync(browser)) continue
  for (const name of readdirSync(browser)
    .filter((entry) => /^chromium-.*\.json$/.test(entry))
    .sort()) {
    const bytes = readFileSync(join(browser, name))
    const entries = JSON.parse(bytes).flatMap((entry) => {
      const record = project(entry)
      return record ? [record] : []
    })
    if (!entries.length) continue
    projected.push(...entries)
    witnesses.push({
      name,
      sha256: digest(bytes),
      run: nativeRuns[index].proof.run,
      offsets: entries.map(
        ({ functions }) => functions[0].ranges[0].startOffset,
      ),
    })
  }
}
assert.ok(projected.length > 0)
const combined = await coverage([...nativeScripts, ...projected])
for (const key of ['statementMap', 'fnMap', 'branchMap']) {
  assert.deepEqual(combined[key], baseline[key])
}
const lines = code.split('\n')
for (const [key, map] of [
  ['s', 'statementMap'],
  ['f', 'fnMap'],
  ['b', 'branchMap'],
]) {
  for (const identifier of Object.keys(baseline[key])) {
    const position =
      baseline[map][identifier].loc?.start ?? baseline[map][identifier].start
    const offset = lines
      .slice(0, position.line - 1)
      .reduce((sum, line) => sum + line.length + 1, position.column)
    const callback = [...browserSpans].some(
      ([start, end]) => start <= offset && offset < end,
    )
    if (!callback)
      assert.deepEqual(combined[key][identifier], baseline[key][identifier])
  }
}
const report = { [source]: combined }
const summary = libCoverage
  .createCoverageMap(report)
  .fileCoverageFor(source)
  .toSummary()
  .toJSON()
const raw = JSON.stringify(report)
console.log(
  JSON.stringify({
    summary,
    repeated: [...repeated.values()],
    orderedSpans: [...browserSpans].sort(
      (first, second) => first[0] - second[0],
    ),
  }),
)
writeFileSync(join(output, 'coverage-final.json'), raw)
writeFileSync(
  join(output, 'proof.json'),
  JSON.stringify({
    revision: process.env.GITHUB_SHA,
    run: process.env.GITHUB_RUN_ID,
    source_sha256: digest(code),
    raw_sha256: digest(raw),
    path: nativeRuns[0].proof.path,
    summary,
    nativeInputs: nativeRuns.map(({ proof, sha256 }) => ({
      run: proof.run,
      revision: proof.revision,
      sha256,
    })),
    browserInputs: witnesses,
    ambiguousLocations: [...repeated.values()],
    gate_closed: false,
  }),
)
assert.equal(repeated.size, 0)
assert.ok(
  Object.values(summary).every(({ total, covered }) => total === covered),
)
