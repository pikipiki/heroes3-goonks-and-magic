import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtempSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { parseAstAsync } from 'vitest/node'
import convert from 'ast-v8-to-istanbul'
import libCoverage from 'istanbul-lib-coverage'
import libReport from 'istanbul-lib-report'
import reports from 'istanbul-reports'

const root = realpathSync(fileURLToPath(new URL('.', import.meta.url)))
const target = join(root, 'cli.mjs')
const run = mkdtempSync(join(root, 'proof-'))
const digest = value => createHash('sha256').update(value).digest('hex')
const source = readFileSync(target)
const hash = digest(source)
const verifySource = () => assert.equal(digest(readFileSync(target)), hash, 'source changed')
const cleanEnv = { ...process.env }
delete cleanEnv.NODE_V8_COVERAGE
const checked = (args, env = cleanEnv) => {
  const child = spawnSync(process.execPath, args, { cwd: root, env, encoding: 'utf8' })
  assert.ifError(child.error)
  assert.equal(child.status, 0, child.stderr || child.stdout)
  return child.stdout
}
const rawDir = join(run, 'child-v8')
mkdirSync(rawDir)
assert.equal(checked(['cli.mjs', 'no'], { ...cleanEnv, NODE_V8_COVERAGE: rawDir }).trim(), 'rejected')
verifySource()
const vDir = join(run, 'vitest-coverage')
console.log(checked([
  'node_modules/vitest/vitest.mjs', 'run', 'cli.test.mjs', '--coverage',
  '--coverage.provider=v8', '--coverage.include=cli.mjs', '--coverage.reporter=json',
  '--coverage.reporter=json-summary', `--coverage.reportsDirectory=${vDir}`, '--maxWorkers=1'
]).trim())
verifySource()
const unit = JSON.parse(readFileSync(join(vDir, 'coverage-final.json'), 'utf8'))
assert.deepEqual(Object.keys(unit), [target], 'unexpected unit coverage target')
const raws = readdirSync(rawDir).filter(name => /^coverage-.*\.json$/u.test(name))
assert.equal(raws.length, 1, 'fixture expects exactly one child report; never guess across retries')
const rawBytes = readFileSync(join(rawDir, raws[0]))
const url = pathToFileURL(target).href
const selected = JSON.parse(rawBytes).result.filter(script => script.url === url)
assert.equal(selected.length, 1, 'target missing or ambiguous in actual child coverage')
const childScript = selected[0]
assert.ok(childScript.functions.length > 0)
for (const fn of childScript.functions) {
  assert.ok(fn.ranges.length > 0)
  for (const range of fn.ranges) {
    assert.ok(Number.isSafeInteger(range.count) && range.count >= 0)
    assert.ok(range.startOffset >= 0 && range.endOffset >= range.startOffset && range.endOffset <= source.toString('utf8').length)
  }
}
const code = source.toString('utf8')
// Apply the same JSON report serialization as Vitest (for example end-of-line
// Infinity columns become null). No hit-count rewriting is performed.
const child = JSON.parse(JSON.stringify(await convert({ code, ast: await parseAstAsync(code), coverage: { functions: childScript.functions, url }, wrapperLength: 0 })))
verifySource()
assert.deepEqual(Object.keys(child), [target], 'unexpected converted child target')
function verifyCompatible(left, right) {
  assert.equal(left.path, right.path)
  for (const field of ['statementMap', 'fnMap', 'branchMap']) {
    assert.deepEqual(left[field], right[field], `unproven mapping: ${field}`)
  }
  for (const data of [left, right]) {
    for (const [counter, map] of [['s','statementMap'],['f','fnMap'],['b','branchMap']]) {
      assert.deepEqual(Object.keys(data[counter]), Object.keys(data[map]), 'unexpected counter keys')
      for (const [id, count] of Object.entries(data[counter])) {
        if (counter === 'b') {
          assert.ok(Array.isArray(count))
          assert.equal(count.length,data[map][id].locations.length)
        } else {
          assert.equal(typeof count, 'number')
        }
        assert.ok((Array.isArray(count) ? count : [count]).every(v => Number.isSafeInteger(v) && v >= 0))
      }
    }
  }
}
verifyCompatible(unit[target], child[target])
// Deliberate negative input for compatibility guard only, never merged or reported.
const incompatible = structuredClone(child[target])
incompatible.statementMap['0'].start.line += 1
assert.throws(() => verifyCompatible(unit[target], incompatible), /unproven mapping/)
const invalid = structuredClone(child[target])
invalid.b['0'][0] = -1
assert.throws(() => verifyCompatible(unit[target], invalid))
const merged = libCoverage.createCoverageMap(structuredClone(unit))
// Only Istanbul's actual merge of two independently observed reports.
merged.merge(structuredClone(child))
const metric = map => libCoverage.createCoverageMap(map).fileCoverageFor(target).toSummary().toJSON()
const summary = { unit: metric(unit), child: metric(child), merged: metric(merged.toJSON()) }
for (const name of ['lines','statements','functions','branches']) {
  assert.equal(summary.merged[name].pct, 100)
  assert.ok(summary.merged[name].total > 0)
  assert.equal(summary.merged[name].total, summary.unit[name].total)
}
assert.ok(summary.unit.branches.pct < 100)
assert.ok(summary.child.branches.pct < 100)
assert.deepEqual(merged.fileCoverageFor(target).toJSON().b['0'], [1,1])
assert.deepEqual(merged.fileCoverageFor(target).toJSON().b['1'], [1,1])
const proof = { sourceFile: target, sourceSha256: hash, rawReportSha256: digest(rawBytes), unitReportSha256: digest(readFileSync(join(vDir,'coverage-final.json'))), summary, negatives: ['mapping mismatch rejected','negative counter rejected'] }
writeFileSync(join(run,'child-istanbul.json'), JSON.stringify(child,null,2)+'\n')
const reportDir = join(run, 'merged-reports')
const context = libReport.createContext({ dir: reportDir, coverageMap: merged })
for (const name of ['json', 'json-summary', 'lcovonly']) reports.create(name).execute(context)
const diskSummary = JSON.parse(readFileSync(join(reportDir,'coverage-summary.json'),'utf8'))
assert.deepEqual(diskSummary[target], summary.merged)
assert.ok(readFileSync(join(reportDir,'lcov.info'),'utf8').includes('BRH:6'))
writeFileSync(join(run,'proof.json'), JSON.stringify(proof,null,2)+'\n')
console.log(JSON.stringify({ run, ...proof },null,2))
