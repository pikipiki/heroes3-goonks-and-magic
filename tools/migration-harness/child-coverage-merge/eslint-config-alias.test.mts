import assert from 'node:assert/strict'
import { test } from 'node:test'
import { validFile, validateCliTargets } from './prepare-cli-subset.mjs'
import { ignoredConfigAlias } from './eslint-config-alias.mts'

const config = 'file:///tmp/fixture/repo/tests/quality/eslint.config.mjs'
const bound = (base: string) => base === config
test('accepts only exact bound ignored ESLint config mtime alias', () => {
  assert.equal(
    ignoredConfigAlias(`${config}?mtime=1797790417272`, bound),
    config,
  )
  for (const url of [
    config,
    `${config}?mtime=1&x=2`,
    `${config}?mtime=1#x`,
    `${config}?mtime=-1`,
    `${config}?foo=1`,
    `${config.replace('eslint.config', 'check-staged-lint')}?mtime=1`,
    `${config.replace('/repo/', '/repo/../repo/')}?mtime=1`,
  ])
    assert.equal(ignoredConfigAlias(url, bound), null, url)
  assert.equal(
    ignoredConfigAlias(`${config}?mtime=1`, () => false),
    null,
  )
})

const sourcePath = '/fixture/coverage-counter.mjs'

test('rejects negative selected counters for each metric', () => {
  const valid = {
    path: sourcePath,
    statementMap: { 0: {} },
    fnMap: { 0: {} },
    branchMap: { 0: { locations: [{}, {}] } },
    s: { 0: 1 },
    f: { 0: 2 },
    b: { 0: [3, 4] },
  }

  for (const invalidCounter of [
    { s: { 0: -1 } },
    { f: { 0: -2 } },
    { b: { 0: [3, -4] } },
  ]) {
    assert.throws(
      () =>
        validFile({ ...valid, ...invalidCounter }, sourcePath, {
          allowNegative: false,
        }),
      { message: `negative target coverage counter: ${sourcePath}` },
    )
  }
})

test('reports negative counters and distinguishes a later branch arm', () => {
  const data = {
    path: sourcePath,
    statementMap: { 0: {} },
    fnMap: { 0: {} },
    branchMap: { 0: { locations: [{}, {}] } },
    s: { 0: -1 },
    f: { 0: -2 },
    b: { 0: [3, -4] },
  }

  assert.deepEqual(validFile(data, sourcePath, { allowNegative: true }), [
    { metric: 's', id: '0', count: -1 },
    { metric: 'f', id: '0', count: -2 },
    { metric: 'b', id: '0', arm: 1, count: -4 },
  ])
})

test('accepts each expanded CLI cohort and rejects a replacement of the same size', () => {
  const six = [
    'tests/quality/check-format.mjs',
    'tests/quality/coverage-inventory.mjs',
    'tools/migration-harness/import-guard-cli.mjs',
    'tests/quality/verify-coverage.mjs',
    'tests/quality/check-dom-css.mjs',
    'tests/quality/check-staged-lint.mjs',
  ]
  const seven = [...six, 'work/browser-tests/retry-browser-crash.mjs']
  const eight = [...seven, 'tests/quality/baseline.mjs']
  const nine = [...eight, 'tests/quality/git-quality.mjs']

  for (const cohort of [six, seven, eight, nine]) {
    assert.doesNotThrow(() => validateCliTargets(cohort.toReversed()))
    assert.throws(
      () =>
        validateCliTargets([
          ...cohort.slice(0, -1),
          'tests/quality/undeclared.mjs',
        ]),
      /CLI target corpus must be exact/,
    )
  }
})
