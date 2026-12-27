import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const [workspace, fixture, rawDir] = process.argv.slice(2)
const quality = join(workspace, 'tests/quality')
const { PNG } = createRequire(join(quality, 'package.json'))('pngjs')
const cli = join(quality, 'compare-screen-matrix.mjs')
const observer = join(quality, 'native-fixtures/screen-matrix-observer.mjs')
const reference = join(fixture, 'reference')

function invoke(args, status, match, changes = {}) {
  const result = spawnSync(
    process.execPath,
    ['--import', observer, cli, ...args],
    {
      cwd: workspace,
      encoding: 'utf8',
      timeout: 60_000,
      env: {
        ...process.env,
        RUNNER_TEMP: fixture,
        GOONK_VISUAL_CHANGES: '',
        GOONK_VISUAL_SHARD: '',
        GOONK_PREFLIGHT_SCREENS: undefined,
        NODE_V8_COVERAGE: rawDir,
        ...changes,
      },
    },
  )
  assert.ifError(result.error)
  const text = result.stdout + result.stderr
  assert.equal(result.status, status, text)
  assert.match(text, match)
}

const reportOf = (name) =>
  JSON.parse(readFileSync(join(fixture, name, 'comparison.json'), 'utf8'))
const hosted = (name) => [reference, join(fixture, name), 'hosted-flow']

function checkArgumentsAndReference() {
  invoke([], 1, /Usage: compare-screen-matrix/)
  invoke([reference, fixture, 'invalid-suite'], 1, /Usage: compare-screen/)
  invoke(hosted('hosted'), 0, /288 screen comparisons, 0 differences/, {
    GITHUB_SHA: undefined,
  })
  invoke(hosted('preflight'), 0, /8 screen comparisons, 0 differences/, {
    GOONK_PREFLIGHT_SCREENS: 'hosted-create-ready',
  })
  const { results } = reportOf('preflight')
  assert.equal(results.length, 8)
  assert.ok(
    results.every(({ file }) =>
      /-hosted-create-ready-(fr|en)-(320|716)\.png$/u.test(file),
    ),
  )
  const failure = { GOONK_FIXTURE_BAD_REFERENCE: '1' }
  invoke(hosted('undeclared'), 1, /Controlled reference capture/, failure)
  invoke(hosted('declared'), 0, /Reference capture skipped for hosted-flow/, {
    ...failure,
    GOONK_VISUAL_CHANGES: 'hosted-flow',
  })
  assert.ok(existsSync(join(fixture, 'declared', 'actual')))
  assert.ok(!existsSync(join(fixture, 'declared', 'comparison.json')))
}

function checkShards() {
  invoke(hosted('impossible'), 1, /Invalid screen matrix shard: 3\/2/, {
    GOONK_VISUAL_SHARD: '3/2',
  })
  const whole = reportOf('hosted').results.map(({ file }) => file)
  const altered = whole.at(-1)
  const parts = [
    ['first', '1/2', 0],
    ['second', '2/2', 1],
  ].flatMap(([name, shard, differences]) => {
    const summary = `144 screen comparisons, ${differences} differences`
    invoke(hosted(name), differences, new RegExp(summary), {
      GOONK_VISUAL_SHARD: shard,
      GOONK_FIXTURE_CHANGED: altered,
    })
    const { results, failures } = reportOf(name)
    assert.deepEqual(
      failures.map(({ file }) => file),
      differences ? [altered] : [],
    )
    return results.map(({ file }) => file)
  })
  assert.equal(parts.length, whole.length)
  assert.deepEqual([...parts].sort(), [...whole].sort())
}

function checkReuse() {
  const output = join(fixture, 'gameplay')
  const cache = join(fixture, 'cache')
  const stored = join(cache, 'gameplay', 'actual')
  mkdirSync(join(cache, 'gameplay'), { recursive: true })
  invoke([reference, output], 0, /1864 screen comparisons, 0 differences/, {
    GOONK_VISUAL_BASELINE: join(fixture, 'absent'),
  })
  renameSync(join(output, 'actual'), stored)
  rmSync(output, { recursive: true })
  const removed = readdirSync(stored).filter((file) =>
    /^deps-matrix-after-.*-hosted-home-/.test(file),
  )
  assert.equal(removed.length, 8)
  for (const name of removed) rmSync(join(stored, name))
  const retired = 'deps-matrix-after-chromium-settings-en-320.json'
  renameSync(join(stored, retired), join(stored, retired.replace('320', '1')))
  const stale = 'matrix-after-chromium-hosted-home-fr-1024.png'
  const image = PNG.sync.read(readFileSync(join(stored, stale)))
  image.data.fill(255)
  writeFileSync(join(stored, stale), PNG.sync.write(image))
  invoke([reference, output, 'gameplay'], 0, /Matched a fresh capture/, {
    GOONK_VISUAL_BASELINE: cache,
  })
  const { results, failures } = reportOf('gameplay')
  assert.equal(failures.length, 0)
  const refreshed = results.find(({ file }) => file === stale)
  assert.equal(refreshed.changedPixels, 0)
  assert.ok(refreshed.cachedChangedPixels > 32)
  const reused = 'deps-matrix-after-webkit-settings-fr-320.json'
  assert.ok(existsSync(join(output, 'actual', reused)))
  assert.ok(!existsSync(join(output, 'actual', retired)))
}

mkdirSync(reference)
checkArgumentsAndReference()
checkShards()
checkReuse()
console.log(
  'The screen matrix comparator keeps its whole and shared contracts.',
)
