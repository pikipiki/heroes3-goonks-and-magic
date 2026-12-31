import { fileURLToPath } from 'node:url'
import { Linter } from 'eslint'
import { expect, test, vi } from 'vitest'
import timeout from './no-set-timeout.mts'
import effect from './no-use-effect.mts'

test.each([
  ['timeout', 'globalThis.setTimeout(callback, timeout)'],
  ['effect', "import { useEffect as run } from 'react'"],
])('reports the %s rule through ESLint', (name, source) => {
  const linter = new Linter()
  const settings = {
    plugins: { policy: { rules: { timeout, effect } } },
    rules: { 'policy/timeout': 'error', 'policy/effect': 'error' },
  } satisfies Linter.Config

  const findings = linter.verify(source, settings)

  expect(findings.map(({ ruleId }) => ruleId)).toEqual([`policy/${name}`])
  expect(linter.verify('dispatch(event)', settings)).toEqual([])
})

test('recovers visual jobs and rejects invalid screenshot verdicts', async () => {
  const launch = process.argv
  const report = vi.spyOn(console, 'log').mockReturnValue(undefined)
  const workspace = fileURLToPath(new URL('../..', import.meta.url))

  try {
    process.argv = [...launch.slice(0, 2), workspace]
    await import('./native-fixtures/visual-runner-contract.mjs')

    expect(report).toHaveBeenCalledWith(
      'Visual runner recovery, process bounds and screenshot verdicts verified.',
    )
  } finally {
    process.argv = launch
    report.mockRestore()
  }
})
