import { expect, test } from 'vitest'
import { cli, copy, fixture, put } from './wave3-fixture.mjs'
const target = 'tests/quality/ci-local.mjs'
function setup(root) {
  copy(root, target)
  put(
    root,
    '.github/workflows/pages.yml',
    `jobs:
  build:
    strategy:
      matrix:
        suite: [alpha, beta]
    steps:
      - name: Alpha local step
        if: "matrix.suite == 'alpha'"
        run: echo alpha
      - name: Beta local step
        if: "matrix.suite == 'beta'"
        run: echo beta
      - name: Install dependencies
        run: npm ci
      - name: Uses action
        uses: actions/checkout@v4
`,
  )
}
test('lists only local applicable steps without executing them', () => {
  fixture((root) => {
    setup(root)
    const result = cli(root, target, ['--list'])
    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout.trim()).toBe(
      'alpha\n  Alpha local step\n\nbeta\n  Beta local step',
    )
  })
})
test('rejects unknown suite and unsupported argument', () => {
  fixture((root) => {
    setup(root)
    const rejected = cli(root, target, ['--list', '--suite', 'gamma'])
    expect(rejected.status).toBe(1)
    expect(rejected.stderr).toContain('Unknown suite gamma')
    const invalid = cli(root, target, ['--bogus'])
    expect(invalid.status).toBe(1)
    expect(invalid.stderr).toContain('Unknown argument --bogus')
  })
})
