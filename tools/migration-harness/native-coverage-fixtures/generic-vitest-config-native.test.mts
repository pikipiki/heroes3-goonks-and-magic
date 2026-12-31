// Run only in an isolated checkout of the exact tooling revision.
// This characterizes configuration callbacks with inert inputs, never loads
// the application or the resolved target modules.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { resolve } from 'node:path'
import config from '../../../tests/quality/vitest.config.mts'
import { coveredModules } from '../../../tests/quality/covered-modules.mts'

import type { TestProjectInlineConfiguration } from '../../../tests/quality/node_modules/vitest/dist/config.js'

if (config.plugins === undefined) {
  throw new Error('Missing plugins')
}
const plugin: unknown = config.plugins[0]
const base = config.root

test('configuration preserves strict coverage thresholds and split test projects', () => {
  if (
    config.test === undefined ||
    config.test.coverage === undefined ||
    config.test.projects === undefined
  ) {
    throw new Error('Missing test settings')
  }
  if (typeof plugin !== 'object' || plugin === null || !('enforce' in plugin)) {
    throw new Error('Missing plugin ordering')
  }
  assert.equal(config.test.coverage.provider, 'v8')
  assert.deepEqual(config.test.coverage.include, coveredModules)
  assert.deepEqual(config.test.coverage.thresholds, {
    lines: 100,
    statements: 100,
    functions: 100,
    branches: 100,
    perFile: true,
  })
  if (
    !config.test.projects.every(
      (
        project,
      ): project is TestProjectInlineConfiguration & {
        test: NonNullable<TestProjectInlineConfiguration['test']>
      } =>
        typeof project === 'object' &&
        project !== null &&
        'test' in project &&
        project.test !== undefined,
    )
  ) {
    throw new Error('Missing project settings')
  }

  assert.deepEqual(
    config.test.projects.map((project) => project.test.name),
    ['node', 'dom', 'react'],
  )
  if (
    config.test.projects[1] === undefined ||
    config.test.projects[2] === undefined ||
    config.test.projects[0] === undefined
  ) {
    throw new Error('Missing test project')
  }

  assert.equal(config.test.projects[1].test.environment, 'jsdom')
  assert.equal(config.test.projects[2].test.environment, 'jsdom')
  if (config.test.projects[0].test.exclude === undefined) {
    throw new Error('Missing project exclusions')
  }
  assert.ok(
    config.test.projects[0].test.exclude.includes(
      'tests/quality/*.dom.test.{mjs,mts}',
    ),
  )
  assert.equal(plugin.enforce, 'pre')
})

test('resolver only routes exact source and importer pairs', () => {
  if (
    typeof plugin !== 'object' ||
    plugin === null ||
    !('resolveId' in plugin) ||
    typeof plugin.resolveId !== 'function'
  ) {
    throw new Error('Missing resolveId')
  }
  if (base === undefined) {
    throw new Error('Missing project root')
  }
  const worker = resolve(base, 'work/vcmi-wasm/lib/html5/opfs-worker.js')
  for (const name of ['storage-cleanup.mjs', 'install.mjs', 'game-menu.mjs']) {
    assert.equal(
      plugin.resolveId('../opfs-worker.js', `/fixture/web/${name}`),
      worker,
    )
    assert.equal(plugin.resolveId('unrelated.js', `/fixture/web/${name}`), null)
  }
  assert.equal(plugin.resolveId('../opfs-worker.js', undefined), null)
  assert.equal(
    plugin.resolveId('../opfs-worker.js', '/fixture/web/unrelated.mjs'),
    null,
  )
  assert.equal(
    plugin.resolveId(
      './web/ui/material-components.mjs',
      '/fixture/web/hosting-bootstrap.mjs',
    ),
    resolve(base, 'generated/web/ui/material-components.mjs'),
  )
  assert.equal(
    plugin.resolveId('./web/ui/material-components.mjs', undefined),
    resolve(base, 'generated/web/ui/material-components.mjs'),
  )
  assert.equal(
    plugin.resolveId(
      './web/ui/material-components.mjs',
      '/fixture/web/unrelated.mjs',
    ),
    null,
  )
  assert.equal(
    plugin.resolveId('unrelated.js', '/fixture/web/hosting-bootstrap.mjs'),
    null,
  )
})

test('transform rejects unrelated modules and handles only the target module with query suffix', () => {
  if (
    typeof plugin !== 'object' ||
    plugin === null ||
    !('transform' in plugin) ||
    typeof plugin.transform !== 'function'
  ) {
    throw new Error('Missing transform')
  }
  const code =
    "import sharp from 'sharp';\nimport JSON5 from 'json5';\nconst untouched = 1;"
  const expected =
    "import sharp from '../../tests/quality/vitest-sharp-stub.mts';\nimport JSON5 from '../../tests/quality/vitest-json5-stub.mts';\nconst untouched = 1;"
  assert.equal(plugin.transform(code, '/fixture/other.mjs?raw'), null)
  assert.equal(
    plugin.transform(code, '/fixture/work/browser-tests/build-goonk.mjs'),
    expected,
  )
  assert.equal(
    plugin.transform(
      code,
      '/fixture/work/browser-tests/build-goonk.mjs?source',
    ),
    expected,
  )
  assert.equal(
    plugin.transform(
      'const untouched = 1;',
      '/fixture/work/browser-tests/build-goonk.mjs',
    ),
    'const untouched = 1;',
  )
})
