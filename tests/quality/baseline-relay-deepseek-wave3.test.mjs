import { expect, test } from 'vitest'
import { existsSync, readFileSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { checkout, cli, copy, fixture, git, put } from './wave3-fixture.mjs'
const target = 'tests/quality/baseline.mjs'
function relay(root, files) {
  copy(root, target)
  copy(root, 'tests/quality/c8.config.json')
  symlinkSync(
    join(checkout, 'tests/quality/node_modules'),
    join(root, 'tests/quality/node_modules'),
    'dir',
  )
  const repo = join(root, 'relay')
  put(
    repo,
    'package.json',
    JSON.stringify({
      name: 'relay-fixture',
      version: '1.0.0',
      scripts: { test: 'node --version' },
    }),
  )
  for (const [path, text] of Object.entries(files)) put(repo, path, text)
  git(repo, 'init', '-q')
  git(repo, 'add', '--all')
  git(repo, 'commit', '--no-gpg-sign', '-qm', 'fixture')
  return repo
}
test('rejects unknown target without running a suite', () => {
  fixture((root) => {
    copy(root, target)
    const result = cli(root, target, ['unknown'])
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Choisir le périmètre')
  })
})
test('filters nested sources and test files from relay coverage', () => {
  fixture((root) => {
    const repo = relay(root, {
      'nested/sample.mjs': 'export const value = 1\n',
      'sample.test.mjs': 'export const test = 1\n',
    })
    const result = cli(root, target, ['relay', repo])
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('Inventaire vide pour relay')
    expect(existsSync(join(root, 'tests/quality/coverage-baseline'))).toBe(
      false,
    )
  })
})
test('creates actual coverage for a root relay module', () => {
  fixture((root) => {
    const repo = relay(root, {
      'sample.mjs': 'console.log("fixture")\n',
      'nested/ignored.mjs': 'export const ignored = 1\n',
    })
    put(
      repo,
      'package.json',
      JSON.stringify({
        name: 'relay-fixture',
        version: '1.0.0',
        scripts: { test: 'node sample.mjs' },
      }),
    )
    const result = cli(root, target, ['relay', repo])
    expect(result.status, result.stderr).toBe(0)
    const dir = join(root, 'tests/quality/coverage-baseline/relay')
    const inventory = JSON.parse(
      readFileSync(join(dir, 'inventory.json'), 'utf8'),
    )
    const summary = JSON.parse(
      readFileSync(join(dir, 'coverage-summary.json'), 'utf8'),
    )
    expect(inventory.files).toEqual(['sample.mjs'])
    expect(summary.total.lines.total).toBeGreaterThan(0)
    expect(summary.total.lines.pct).toBe(100)
  })
})
