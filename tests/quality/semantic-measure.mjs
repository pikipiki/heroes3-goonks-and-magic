// Native evidence for reviewed generic semantic tests only. Real native V8 target scripts bound to exact source bytes.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { convert } from 'ast-v8-to-istanbul'
import { parseAstAsync } from 'vite'
import libCoverage from 'istanbul-lib-coverage'
const [capture, output] = process.argv.slice(2)
const paths = [
  'tests/quality/git-quality.mjs',
  'tests/quality/ci-local.mjs',
  'tests/quality/visual-queue.mjs',
]
const expected = new Set(paths)
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex')
const coverage = libCoverage.createCoverageMap()
const evidence = []
for (const entry of readdirSync(capture).sort()) {
  const dir = join(capture, entry)
  const binding = JSON.parse(readFileSync(join(dir, 'source-map.json'), 'utf8'))
  assert.equal(binding.version, 1)
  assert.deepEqual(binding.ignored, [])
  assert.equal(binding.files.length, 1)
  const entryFile = binding.files[0]
  const manifest = {
    path: entryFile.projectPath,
    url: entryFile.fixtureUrl,
    sha256: entryFile.sha256,
  }
  assert(expected.has(manifest.path), 'unexpected source')
  assert.equal(entryFile.snapshotPath, `sources/${manifest.path}`)
  const file = resolve(manifest.path)
  const bytes = readFileSync(file)
  assert.equal(sha(bytes), manifest.sha256)
  assert.equal(
    sha(readFileSync(join(dir, entryFile.snapshotPath))),
    manifest.sha256,
  )
  let found = 0
  for (const name of readdirSync(join(dir, 'raw')).sort()) {
    const raw = readFileSync(join(dir, 'raw', name))
    const data = JSON.parse(raw)
    const scripts = data.result.filter((script) => script.url === manifest.url)
    assert(scripts.length <= 1)
    for (const script of scripts) {
      assert(
        script.functions.length > 0 &&
          script.functions.some((func) =>
            func.ranges.some((range) => range.count > 0),
          ),
        'no actual execution',
      )
      for (const func of script.functions)
        for (const range of func.ranges)
          assert(
            Number.isSafeInteger(range.count) &&
              range.count >= 0 &&
              range.startOffset >= 0 &&
              range.endOffset <= bytes.toString('utf8').length,
          )
      const code = bytes.toString('utf8')
      const result = await convert({
        code,
        ast: await parseAstAsync(code),
        coverage: {
          functions: script.functions,
          url: pathToFileURL(file).href,
        },
        wrapperLength: 0,
      })
      assert.deepEqual(Object.keys(result), [file])
      coverage.merge(result)
      found += 1
      evidence.push({
        target: manifest.path,
        sourceSha256: manifest.sha256,
        rawSha256: sha(raw),
        invocation: entry,
      })
    }
  }
  assert(found > 0, 'missing target execution')
}
assert.deepEqual(
  coverage.files().sort(),
  paths.map((path) => resolve(path)).sort(),
)
const summary = {}
for (const path of paths) {
  const report = coverage.fileCoverageFor(resolve(path))
  const metrics = report.toSummary().toJSON()
  for (const key of ['lines', 'statements', 'functions', 'branches'])
    assert(
      metrics[key].total > 0 &&
        metrics[key].covered >= 0 &&
        metrics[key].covered <= metrics[key].total,
    )
  summary[path] = metrics
}
mkdirSync(output, { recursive: true })
writeFileSync(
  join(output, 'coverage-final.json'),
  JSON.stringify(coverage.toJSON(), null, 2) + '\n',
)
writeFileSync(
  join(output, 'coverage-summary.json'),
  JSON.stringify(summary, null, 2) + '\n',
)
writeFileSync(
  join(output, 'provenance.json'),
  JSON.stringify({ revision: process.env.GITHUB_SHA, evidence }, null, 2) +
    '\n',
)
console.log(JSON.stringify(summary, null, 2))
