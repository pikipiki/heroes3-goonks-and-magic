// Run only in an isolated checkout of the exact tooling revision.
// This characterizes configuration callbacks with inert inputs, never loads
// the application or the resolved target modules.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import config from '../../../tests/quality/vitest.config.mts'
import { coveredModules } from '../../../tests/quality/covered-modules.mts'

const plugin = config.plugins[0]
const base = config.root

test('configuration preserves strict coverage thresholds and split test projects', () => {
  assert.equal(config.test.coverage.provider, 'v8')
  assert.deepEqual(config.test.coverage.include, coveredModules)
  assert.deepEqual(config.test.coverage.thresholds, {
    lines: 100, statements: 100, functions: 100, branches: 100, perFile: true,
  })
  assert.deepEqual(config.test.projects.map(project => project.test.name), ['node', 'dom', 'react'])
  assert.equal(config.test.projects[1].test.environment, 'jsdom')
  assert.equal(config.test.projects[2].test.environment, 'jsdom')
  assert.ok(config.test.projects[0].test.exclude.includes('tests/quality/*.dom.test.{mjs,mts}'))
  assert.equal(plugin.enforce, 'pre')
})

test('resolver only routes exact source and importer pairs', () => {
  const worker = resolve(base, 'work/vcmi-wasm/lib/html5/opfs-worker.js')
  for (const name of ['storage-cleanup.mjs', 'install.mjs', 'game-menu.mjs']) {
    assert.equal(plugin.resolveId('../opfs-worker.js', `/fixture/web/${name}`), worker)
    assert.equal(plugin.resolveId('unrelated.js', `/fixture/web/${name}`), null)
  }
  assert.equal(plugin.resolveId('../opfs-worker.js', undefined), null)
  assert.equal(plugin.resolveId('../opfs-worker.js', '/fixture/web/unrelated.mjs'), null)
  assert.equal(plugin.resolveId('./web/ui/material-components.mjs', '/fixture/web/hosting-bootstrap.mjs'), resolve(base, 'generated/web/ui/material-components.mjs'))
  assert.equal(plugin.resolveId('./web/ui/material-components.mjs', undefined), resolve(base, 'generated/web/ui/material-components.mjs'))
  assert.equal(plugin.resolveId('./web/ui/material-components.mjs', '/fixture/web/unrelated.mjs'), null)
  assert.equal(plugin.resolveId('unrelated.js', '/fixture/web/hosting-bootstrap.mjs'), null)
})

test('transform rejects unrelated modules and handles only the target module with query suffix', () => {
  const code = "import sharp from 'sharp';\nimport JSON5 from 'json5';\nconst untouched = 1;"
  const expected = "import sharp from '../../tests/quality/vitest-sharp-stub.mts';\nimport JSON5 from '../../tests/quality/vitest-json5-stub.mjs';\nconst untouched = 1;"
  assert.equal(plugin.transform(code, '/fixture/other.mjs?raw'), null)
  assert.equal(plugin.transform(code, '/fixture/work/browser-tests/build-goonk.mjs'), expected)
  assert.equal(plugin.transform(code, '/fixture/work/browser-tests/build-goonk.mjs?source'), expected)
  assert.equal(plugin.transform('const untouched = 1;', '/fixture/work/browser-tests/build-goonk.mjs'), 'const untouched = 1;')
})
