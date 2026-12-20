import { describe, expect, it } from 'vitest'
import { cli, copy, fixture, put } from './wave3-fixture.mjs'

const tool = 'tests/quality/ci-local.mjs'

const workflow = `name: ci
on: push
jobs:
  build:
    strategy:
      matrix:
        suite: [alpha, beta]
    steps:
      - name: Unconditional local
        run: echo one
      - name: Uses action
        uses: actions/checkout@v4
      - name: Install deps
        run: echo install
      - name: Matrix OR
        if: matrix.suite == 'alpha' || matrix.suite == 'beta'
        run: echo two
      - name: Matrix alpha only
        if: \${{ !cancelled() && matrix.suite == 'alpha' }}
        run: echo three
      - name: Missing run
`

describe('ci-local --list conditions', () => {
  it('lists unconditional, matrix OR and !cancelled() steps; omits uses/install/missing-run', () => {
    fixture((root) => {
      put(root, '.github/workflows/pages.yml', workflow)
      const entry = copy(root, tool)
      const result = cli(root, tool, ['--list'], entry, entry)
      expect(result.status, result.stderr).toBe(0)
      const output = result.stdout
      expect(output).toContain('Unconditional local')
      expect(output).toContain('Matrix OR')
      expect(output).toContain('Matrix alpha only')
      expect(output).not.toContain('Uses action')
      expect(output).not.toContain('Install deps')
      expect(output).not.toContain('Missing run')
      expect(output).toContain('alpha')
      expect(output).toContain('beta')
    })
  })

  it('lists an explicit suite without executing the step filter', () => {
    fixture((root) => {
      put(root, '.github/workflows/pages.yml', workflow)
      const entry = copy(root, tool)
      const result = cli(
        root,
        tool,
        ['--list', '--suite', 'alpha', '--step', 'Matrix'],
        entry,
        entry,
      )
      expect(result.status, result.stderr).toBe(0)
      expect(result.stdout).toContain('alpha')
      expect(result.stdout).not.toContain('beta')
      expect(result.stdout).toContain('Matrix OR')
      expect(result.stdout).toContain('Unconditional local')
    })
  })

  it('fails with exact message for unsupported condition', () => {
    fixture((root) => {
      put(
        root,
        '.github/workflows/pages.yml',
        workflow +
          `\n      - name: Unsupported condition\n        if: github.event_name == 'push'\n        run: echo four\n`,
      )
      const entry = copy(root, tool)
      const result = cli(root, tool, ['--list'], entry, entry)
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        "Unsupported condition: github.event_name == 'push'",
      )
    })
  })
})
