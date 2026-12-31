import { expect, test } from 'vitest'
import { existsSync, readFileSync, symlinkSync } from 'node:fs'
import { join } from 'node:path'
import { checkout, cli, copy, fixture, git, put } from './wave3-fixture.mts'

const target = 'tests/quality/baseline.mjs'

function relay(root: string, files: Record<string, string>): string {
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
    const inventory: unknown = JSON.parse(
      readFileSync(join(dir, 'inventory.json'), 'utf8'),
    )
    const summary: unknown = JSON.parse(
      readFileSync(join(dir, 'coverage-summary.json'), 'utf8'),
    )

    if (typeof inventory !== 'object' || inventory === null) {
      throw new Error('Missing object')
    }

    if (!('files' in inventory)) {
      throw new Error('Missing files')
    }

    expect(inventory.files).toEqual(['sample.mjs'])

    if (typeof summary !== 'object' || summary === null) {
      throw new Error('Missing object')
    }

    if (!('total' in summary)) {
      throw new Error('Missing total')
    }

    if (typeof summary.total !== 'object' || summary.total === null) {
      throw new Error('Missing object')
    }

    if (!('lines' in summary.total)) {
      throw new Error('Missing lines')
    }

    if (
      typeof summary.total.lines !== 'object' ||
      summary.total.lines === null
    ) {
      throw new Error('Missing object')
    }

    if (!('total' in summary.total.lines)) {
      throw new Error('Missing total')
    }

    if (!('pct' in summary.total.lines)) {
      throw new Error('Missing percentage')
    }

    expect(summary.total.lines.total).toBeGreaterThan(0)
    expect(summary.total.lines.pct).toBe(100)
  })
})

test('rejects a genuine report that cannot contain a deleted tracked module', () => {
  fixture((root) => {
    const repo = relay(root, {
      'sample.mjs': 'console.log("fixture")\n',
      'obsolete.mjs': 'export const obsolete = 1\n',
    })

    put(
      repo,
      'cleanup.cjs',
      'require("node:fs").unlinkSync("obsolete.mjs")\nrequire("./sample.mjs")\n',
    )
    put(
      repo,
      'package.json',
      JSON.stringify({
        name: 'relay-fixture',
        version: '1.0.0',
        scripts: { test: 'node cleanup.cjs' },
      }),
    )

    const result = cli(root, target, ['relay', repo])

    expect(result.status).toBe(1)
    expect(result.stderr).toContain(
      'Le rapport ne correspond pas à l’inventaire',
    )
  })
})

test('collects genuine reports for three synthetic input directory scopes', () => {
  fixture((root) => {
    copy(root, target)
    copy(root, 'tests/quality/c8.config.json')
    symlinkSync(
      join(checkout, 'tests/quality/node_modules'),
      join(root, 'tests/quality/node_modules'),
      'dir',
    )

    const sources = [
      'src/sample.mjs',
      'scripts/helper.mjs',
      'work/vcmi-wasm/lib/html5/dialogs.js',
      'work/vcmi-wasm/lib/html5/libopfs.js',
      'work/vcmi-wasm/lib/html5/opfs-worker.js',
    ]

    for (const path of sources) put(root, path, 'export const fixture = 1\n')

    put(
      root,
      'package.json',
      JSON.stringify({
        name: 'scope-fixture',
        version: '1.0.0',
        type: 'module',
        scripts: { test: 'node exercise.mjs' },
      }),
    )
    put(
      root,
      'exercise.mjs',
      sources.map((path) => `import './${path}'`).join('\n'),
    )
    git(root, 'init', '-q')
    git(root, 'add', 'package.json', 'exercise.mjs', 'src', 'scripts', 'work')
    git(root, 'commit', '--no-gpg-sign', '-qm', 'fixture')

    const result = cli(root, target, ['game'])

    expect(result.status, result.stderr).toBe(0)

    for (const [scope, count] of [
      ['frontend', 1],
      ['scripts', 1],
      ['engine-bridge', 3],
    ] satisfies [string, number][]) {
      const directory = join(root, 'tests/quality/coverage-baseline', scope)
      const report: unknown = JSON.parse(
        readFileSync(join(directory, 'inventory.json'), 'utf8'),
      )

      if (typeof report !== 'object' || report === null) {
        throw new Error('Missing object')
      }

      if (!('files' in report)) {
        throw new Error('Missing files')
      }

      expect(report.files).toHaveLength(count)
    }
  })
})
