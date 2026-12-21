import { expect, test } from 'vitest'
import { cli, copy, fixture, git, put } from './wave3-fixture.mjs'
const target = 'tests/quality/ci-local.mjs'
const workflow = `jobs:
  build:
    strategy:
      matrix:
        suite: [alpha]
    steps:
      - name: Marker
        run: printf marker
      - name: False gate
        run: 'false'
      - name: Final marker
        run: printf final
`
test('stops at a failed synthetic step unless keep-going is enabled', () => {
  fixture((root) => {
    copy(root, target)
    put(root, '.github/workflows/pages.yml', workflow)
    git(root, 'init', '-q')
    git(
      root,
      'remote',
      'add',
      'origin',
      'https://example.invalid/owner/repo.git',
    )
    git(root, 'add', '.')
    git(root, 'commit', '-qm', 'fixture')
    git(root, 'update-ref', 'refs/remotes/origin/main', 'HEAD')
    const stopped = cli(root, target, ['--suite', 'alpha'])
    const continued = cli(root, target, ['--suite', 'alpha', '--keep-going'])
    expect(stopped.status, stopped.stderr).toBe(1)
    expect(continued.status, continued.stderr).toBe(1)
    expect(stopped.stdout).toContain('PASS Marker')
    expect(continued.stdout).toContain('PASS Marker')
    expect(stopped.stdout).not.toContain('PASS Final marker')
    expect(continued.stdout).toContain('PASS Final marker')
    expect(stopped.stdout).toContain('FAIL alpha: False gate')
    expect(continued.stdout).toContain('FAIL alpha: False gate')
  })
})

test('lists synthetic local steps but omits the pnpm installation step', () => {
  fixture((root) => {
    copy(root, target)
    put(
      root,
      '.github/workflows/pages.yml',
      `${workflow}      - name: Dependencies
        run: pnpm install --frozen-lockfile --ignore-scripts
`,
    )
    const listed = cli(root, target, ['--suite', 'alpha', '--list'])
    expect(listed.status, listed.stderr).toBe(0)
    expect(listed.stdout).toContain('Marker')
    expect(listed.stdout).not.toContain('Dependencies')
  })
})
