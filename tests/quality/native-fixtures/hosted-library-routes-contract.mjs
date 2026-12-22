import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import {
  cpSync,
  mkdirSync,
  readFileSync,
  unlinkSync,
  writeFileSync,
} from 'node:fs'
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
function invoke(args, status, message, overrides = {}) {
  const result = spawnSync(
    process.execPath,
    ['--import', observer, cli, ...args],
    {
      cwd: workspace,
      encoding: 'utf8',
      env: {
        ...process.env,
        GOONK_VISUAL_CHANGES: '',
        NODE_V8_COVERAGE: rawDir,
        ...overrides,
      },
      timeout: 420_000,
    },
  )
  assert.ifError(result.error)
  assert.equal(result.status, status, result.stdout + result.stderr)
  assert.match(result.stdout + result.stderr, message)
}
invoke([reference, output], 0, /80 hosted library comparisons, 0 differences/)
const style = join(reference, 'web/game-menu.css')
writeFileSync(
  style,
  [
    '@import url("https://fixture.invalid/outside-origin.css");',
    '@import url("/outside-fixture.css");',
    '@import url("/web/missing-route.css");',
    readFileSync(style, 'utf8'),
  ].join('\n'),
)
invoke(
  [reference, join(fixture, 'page-error')],
  1,
  /Deliberate fixture page error/,
  {
    COMPARATOR_FIXTURE_ERROR_PAGE: '1',
  },
)
invoke(
  [reference, join(fixture, 'populated-error')],
  1,
  /Hosted library capture failed.*saved/,
  {
    COMPARATOR_FIXTURE_ERROR_PAGE: '3',
  },
)
const directory = join(reference, 'web/game-menu.mjs')
unlinkSync(directory)
mkdirSync(directory)
invoke([reference, join(fixture, 'unreadable')], 1, /EISDIR/)
console.log(
  'Comparator verified identical images, controlled page errors and asset routes.',
)
