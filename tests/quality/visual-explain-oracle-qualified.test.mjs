import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { expect, test } from 'vitest'
import { checkout, cli, fixture, put } from './wave3-fixture.mjs'
const target = 'tests/quality/visual-queue.mjs'
function setup(root) {
  const baselineDir = join(root, 'baseline')
  mkdirSync(baselineDir)
  put(
    root,
    'run/queue.json',
    JSON.stringify({
      version: 1,
      context: { baselineDir, base: { sha: 'abc123' } },
      jobs: [],
      impact: {
        screens: { 'suite/alpha': ['fixture reason'] },
        skipped: ['suite/beta'],
      },
    }),
  )
}
function invoke(root, ...args) {
  const source = join(checkout, target)
  return cli(
    root,
    target,
    ['explain', ...args, '--run', join(root, 'run')],
    source,
    source,
  )
}
test('distinguishes captured, unchanged and unknown screens', () => {
  fixture((root) => {
    setup(root)
    const captured = invoke(root, 'suite/alpha')
    expect(captured.status, captured.stderr).toBe(0)
    expect(captured.stdout).toContain('suite/alpha : capturé')
    expect(captured.stdout).toContain('fixture reason')
    const skipped = invoke(root, 'suite/beta')
    expect(skipped.status, skipped.stderr).toBe(0)
    expect(skipped.stdout).toContain('suite/beta : prouvé inchangé')
    const unknown = invoke(root, 'suite/unknown')
    expect(unknown.status, unknown.stderr).toBe(0)
    expect(unknown.stdout).toContain('suite/unknown : écran inconnu')
    const missing = invoke(root)
    expect(missing.status).toBe(1)
    expect(missing.stderr).toContain('Usage : explain')
  })
})
