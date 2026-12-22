import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const [workspace, fixture, rawDir] = process.argv.slice(2)
const cli = join(workspace, 'tests/quality/compare-hosted-library.mjs')
const observer = join(
  workspace,
  'tests/quality/native-fixtures/hosted-library-observer.mjs',
)
const reference = join(fixture, 'reference')
const output = join(fixture, 'comparison')
mkdirSync(reference)
cpSync(join(workspace, 'web'), join(reference, 'web'), { recursive: true })
const stylesheet = join(reference, 'web/game-menu.css')
writeFileSync(
  stylesheet,
  readFileSync(stylesheet, 'utf8') +
    '\n@media (width: 360px) { html::after { content: ""; position: fixed; inset: auto 0 0; height: 24px; z-index: 2147483647; background: rgb(0, 130, 120); pointer-events: none; } }\n',
)
function invoke(args, error, observerArgs = []) {
  const result = spawnSync(process.execPath, [...observerArgs, cli, ...args], {
    cwd: workspace,
    encoding: 'utf8',
    env: { ...process.env, GOONK_VISUAL_CHANGES: '', NODE_V8_COVERAGE: rawDir },
    timeout: 420_000,
  })
  assert.ifError(result.error)
  assert.equal(result.status, 1, result.stdout + result.stderr)
  assert.match(result.stdout + result.stderr, error)
}
invoke([], /Usage: compare-hosted-library/)
invoke(
  [reference, output],
  /80 hosted library comparisons, [1-9][0-9]* differences/,
  ['--import', observer],
)
const { comparisons, differences } = JSON.parse(
  readFileSync(join(output, 'comparison.json'), 'utf8'),
)
assert.equal(comparisons.length, 80)
assert.equal(differences.length, 8)
assert.ok(
  differences.every(
    ({ name, changedPixels }) =>
      name.includes('-360x640-') && changedPixels > 32,
  ),
)
assert.ok(
  comparisons
    .filter(({ name }) => !name.includes('-360x640-'))
    .every(({ changedPixels }) => changedPixels === 0),
)
console.log(
  'Hosted library comparator verified on 80 cases with 72 equal pairs and 8 deliberate differences.',
)
