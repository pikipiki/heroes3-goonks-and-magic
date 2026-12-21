import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const [workspace, fixture, rawDir] = process.argv.slice(2)
const { PNG } = createRequire(join(workspace, 'tests/quality/package.json'))('pngjs')
const cli = join(workspace, 'tests/quality/compare-temporary-boot.mjs')
const observer = join(workspace, 'tests/quality/native-fixtures/boot-compare-observer.mjs')
const current = join(fixture, 'packaged-fixture')
const reference = join(fixture, 'reference-fixture')
const comparisons = join(fixture, 'comparison')
const changed = join(fixture, 'changed')

function invoke(args, status, match, trace = false) {
  const options = trace ? ['--import', observer] : []
  const result = spawnSync(process.execPath, [...options, cli, ...args], {
    cwd: workspace,
    encoding: 'utf8',
    timeout: 420_000,
    env: { ...process.env, GOONK_VISUAL_CHANGES: '', NODE_V8_COVERAGE: rawDir },
  })
  assert.ifError(result.error)
  assert.equal(result.status, status, result.stdout + result.stderr)
  assert.match(result.stdout + result.stderr, match)
}

for (const path of [current, reference]) {
  mkdirSync(path)
  cpSync(join(workspace, 'web'), join(path, 'web'), { recursive: true })
}
const icon = new PNG({ width: 16, height: 16 })
icon.data.fill(255)
writeFileSync(join(current, 'dosvcmi.png'), PNG.sync.write(icon))
invoke([], 1, /Usage: compare-temporary-boot/)
invoke([reference, current, comparisons], 0, /64 startup and installation comparisons, 0 differences/, true)
const same = JSON.parse(readFileSync(join(comparisons, 'comparison.json'), 'utf8'))
assert.equal(same.length, 64)
assert.ok(same.every(({ changedPixels }) => changedPixels === 0))

appendFileSync(join(current, 'web/boot-screen.css'), '\nhtml::after { content: \"\"; position: fixed; inset: auto 0 0; height: 24px; z-index: 2147483647; background: rgb(0, 130, 120); pointer-events: none; }\n')
invoke([reference, current, changed], 1, /64 startup and installation comparisons, [1-9][0-9]* differences/)
const altered = JSON.parse(readFileSync(join(changed, 'comparison.json'), 'utf8'))
assert.equal(altered.length, 64)
assert.ok(altered.some(({ changedPixels }) => changedPixels > 32))
console.log('Boot comparator verified on all eight startup phases and a controlled pixel change.')
