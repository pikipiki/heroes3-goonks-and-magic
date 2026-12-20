import { expect, test } from 'vitest'
import { existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { checkout, cli, fixture } from './wave3-fixture.mjs'
const target = 'tests/quality/visual-queue.mjs'
function invoke(root, args) {
  const source = join(checkout, target)
  return cli(root, target, args, source, source)
}
test('prints help and rejects an unknown option without planning', () => {
  fixture((root) => {
    const result = invoke(root, [])
    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout).toContain(
      'Usage : node tests/quality/visual-queue.mjs',
    )
    expect(result.stdout).toContain('--attempts 3 --run')
    const invalid = invoke(root, ['help', '--bogus'])
    expect(invalid.status).toBe(1)
    expect(invalid.stderr).toContain('Option inconnue : --bogus')
  })
})
test('rejects absent and empty cache without running jobs', () => {
  fixture((root) => {
    const resume = invoke(root, ['resume'])
    expect(resume.status).toBe(1)
    expect(resume.stderr).toContain('Aucune exécution enregistrée')
    const directory = join(root, 'cache/runs/empty')
    mkdirSync(directory, { recursive: true })
    const report = invoke(root, ['report'])
    expect(report.status).toBe(1)
    expect(report.stderr).toContain('Aucune exécution enregistrée')
    expect(existsSync(join(directory, 'queue.json'))).toBe(false)
  })
})
