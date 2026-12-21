import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const [workspace, fixture, rawDir] = process.argv.slice(2)
const { PNG } = createRequire(join(workspace, 'tests/quality/package.json'))('pngjs')
const cli = join(workspace, 'tests/quality/compare-screen-matrix.mjs')
const observer = join(workspace, 'tests/quality/native-fixtures/screen-matrix-observer.mjs')
const reference = join(fixture, 'reference')
const cache = join(fixture, 'cache')
const stored = join(cache, 'gameplay', 'actual')
const output = join(fixture, 'gameplay')
mkdirSync(reference)
mkdirSync(join(cache, 'gameplay'), { recursive: true })

function invoke(args, status, match, changes = {}) {
  const env = {
    ...process.env,
    RUNNER_TEMP: fixture,
    GOONK_VISUAL_CHANGES: '',
    NODE_V8_COVERAGE: rawDir,
    ...changes,
  }
  const result = spawnSync(process.execPath, ['--import', observer, cli, ...args], {
    cwd: workspace, encoding: 'utf8', env, timeout: 60_000,
  })
  assert.ifError(result.error)
  assert.equal(result.status, status, result.stdout + result.stderr)
  assert.match(result.stdout + result.stderr, match)
}

invoke([], 1, /Usage: compare-screen-matrix/)
invoke([reference, output, 'invalid-suite'], 1, /Usage: compare-screen-matrix/)
invoke([reference, join(fixture, 'missing-cache'), 'hosted-flow'], 0, /288 screen comparisons, 0 differences/, {
  GITHUB_SHA: undefined,
  GOONK_VISUAL_BASELINE: cache,
})
mkdirSync(join(cache, 'incomplete-cache', 'actual'), { recursive: true })
invoke([reference, join(fixture, 'incomplete-cache'), 'hosted-flow'], 0, /288 screen comparisons, 0 differences/, {
  GOONK_VISUAL_BASELINE: cache,
})
invoke([reference, join(fixture, 'undeclared'), 'hosted-flow'], 1, /Controlled reference capture failure/, { GOONK_FIXTURE_BAD_REFERENCE: '1' })
invoke([reference, join(fixture, 'declared'), 'hosted-flow'], 0, /Reference capture skipped for hosted-flow/, {
  GOONK_FIXTURE_BAD_REFERENCE: '1', GOONK_VISUAL_CHANGES: 'hosted-flow',
})
assert.ok(existsSync(join(fixture, 'declared', 'actual')))
assert.ok(!existsSync(join(fixture, 'declared', 'comparison.json')))
invoke([reference, output], 0, /[1-9][0-9]+ screen comparisons, 0 differences/)
const baseline = join(output, 'actual')
const { renameSync } = await import('node:fs')
renameSync(baseline, stored)
rmSync(output, { recursive: true })
const cachedVariant = 'matrix-after-chromium-hosted-home-fr-1024.png'
const files = readdirSync(stored)
const removed = files.filter(file => file.startsWith('deps-matrix-after-') && file.includes('-hosted-home-'))
assert.equal(removed.length, 8)
for (const name of removed) rmSync(join(stored, name))
const image = PNG.sync.read(readFileSync(join(stored, cachedVariant)))
image.data.fill(255)
writeFileSync(join(stored, cachedVariant), PNG.sync.write(image))
invoke([reference, output, 'gameplay'], 0, /Matched a fresh capture of the deployed reference/, {
  GOONK_VISUAL_BASELINE: cache,
  GOONK_FIXTURE_REMOVE_DEP: join(stored, 'deps-matrix-after-chromium-settings-fr-320.json'),
})
const report = JSON.parse(readFileSync(join(output, 'comparison.json'), 'utf8'))
assert.equal(report.failures.length, 0)
const refreshed = report.results.find(({ file }) => file === cachedVariant)
assert.equal(refreshed.changedPixels, 0)
assert.ok(refreshed.cachedChangedPixels > 32)
assert.ok(existsSync(join(output, 'actual', 'deps-matrix-after-webkit-settings-fr-320.json')))
assert.ok(!existsSync(join(output, 'actual', 'deps-matrix-after-chromium-settings-fr-320.json')))
console.log('Screen matrix orchestration verified full capture, partial reuse, cache refresh and declared reference failure.')
