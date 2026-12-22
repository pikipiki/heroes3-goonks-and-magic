import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync, realpathSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { mergeScriptCovs } from '@bcoe/v8-coverage'
import convert from 'ast-v8-to-istanbul'
import { parseAstAsync } from 'vitest/node'
import libCoverage from 'istanbul-lib-coverage'
const [rawDir, proofDir, committed, target] = process.argv.slice(2)
const source = realpathSync(committed),
  code = readFileSync(source, 'utf8'),
  url = pathToFileURL(source).href
assert.equal(code, readFileSync(committed, 'utf8'))
const hash = (content) => createHash('sha256').update(content).digest('hex')
const scripts = [],
  inputs = []
for (const name of readdirSync(rawDir)
  .filter((entry) => /^coverage-.*\.json$/.test(entry))
  .sort()) {
  const bytes = readFileSync(join(rawDir, name)),
    hits = JSON.parse(bytes).result.filter((entry) => entry.url === url)
  assert.ok(hits.length <= 1)
  if (!hits.length) continue
  for (const fragment of hits[0].functions)
    for (const range of fragment.ranges)
      assert.ok(
        Number.isSafeInteger(range.count) &&
          range.count >= 0 &&
          range.startOffset >= 0 &&
          range.endOffset <= code.length &&
          range.startOffset < range.endOffset,
      )
  scripts.push(hits[0])
  inputs.push({ name, sha256: hash(bytes) })
}
assert.ok(scripts.length >= 2)
const report = JSON.parse(
  JSON.stringify(
    await convert({
      code,
      ast: await parseAstAsync(code),
      coverage: {
        functions: mergeScriptCovs(structuredClone(scripts)).functions,
        url,
      },
      wrapperLength: 0,
    }),
  ),
)
assert.deepEqual(Object.keys(report), [source])
const data = report[source]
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
  ].every((amount) => Number.isSafeInteger(amount) && amount >= 0),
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
    inputs,
    gate_closed: false,
  }),
)
writeFileSync(join(proofDir, 'target-ranges.json'), JSON.stringify(scripts))
