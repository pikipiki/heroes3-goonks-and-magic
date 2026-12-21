import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import { caseModuleSuites, toolingIndex } from '../../tests/quality/visual/tooling-graph.mjs'
import { screenCases, supplementalScreenSuites } from '../../work/browser-tests/material-screen-cases.mjs'

const root = process.cwd()
const suites = { gameplay: screenCases, ...supplementalScreenSuites }
const measurements = []
for (const iteration of Array.from({ length: 10 }, (_unused, counter) => counter + 1)) {
  const started = performance.now()
  const used = process.cpuUsage()
  const caseOwners = await caseModuleSuites(root, suites)
  const discovered = performance.now()
  const graph = toolingIndex(root, caseOwners)
  const indexed = performance.now()
  const cpu = process.cpuUsage(used)
  const metadata = {
    owners: [...caseOwners].sort(),
    full: [...graph.full].sort(),
    scoped: [...graph.suitesByFile].sort(),
  }
  assert.ok(metadata.owners.length)
  assert.ok(metadata.full.length)
  measurements.push({
    iteration,
    discoveryMs: discovered - started,
    graphMs: indexed - discovered,
    totalMs: indexed - started,
    cpuMs: (cpu.user + cpu.system) / 1000,
    rssBytes: process.memoryUsage().rss,
    fullFiles: metadata.full.length,
    scopedFiles: metadata.scoped.length,
    ownerModules: metadata.owners.length,
    resultSha256: createHash('sha256').update(JSON.stringify(metadata)).digest('hex'),
  })
}

assert.equal(new Set(measurements.map(item => item.resultSha256)).size, 1)
await writeFile(process.argv[2], JSON.stringify({
  run: Number(process.env.GITHUB_RUN_ID),
  revision: process.env.GITHUB_SHA,
  node: process.version,
  suites: Object.keys(suites).length,
  scope: 'Real visual dependency inputs in the Node tooling graph',
  measurements,
}, null, 2) + '\n')
