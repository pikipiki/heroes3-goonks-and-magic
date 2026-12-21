import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const [workspace, fixture, rawDir] = process.argv.slice(2)
const { PNG } = createRequire(join(workspace, 'tests/quality/package.json'))('pngjs')
const cli = join(workspace, 'tests/quality/compare-temporary-boot.mjs')
const current = join(fixture, 'packaged-fixture')
const reference = join(fixture, 'reference-fixture')

for (const path of [current, reference]) {
  mkdirSync(path)
  cpSync(join(workspace, 'web'), join(path, 'web'), { recursive: true })
}
const icon = new PNG({ width: 16, height: 16 })
icon.data.fill(255)
writeFileSync(join(current, 'dosvcmi.png'), PNG.sync.write(icon))
const stylesheet = join(reference, 'web/boot-screen.css')
writeFileSync(stylesheet, [
  '@import url("https://fixture.invalid/foreign.css");',
  '@import url("/outside.css");',
  '@import url("/web/absent.css");',
  readFileSync(stylesheet, 'utf8'),
].join('\n'))
const directory = join(reference, 'web', 'boot-screen.mjs')
unlinkSync(directory)
mkdirSync(directory)
const result = spawnSync(process.execPath, [cli, reference, current, join(fixture, 'routes')], {
  cwd: workspace,
  encoding: 'utf8',
  timeout: 60_000,
  env: { ...process.env, GOONK_VISUAL_CHANGES: '', NODE_V8_COVERAGE: rawDir },
})
assert.ifError(result.error)
assert.equal(result.status, 1, result.stdout + result.stderr)
assert.match(result.stderr, /EISDIR/)
console.log('Route fixture exercised foreign, outside, missing and unreadable asset requests.')
