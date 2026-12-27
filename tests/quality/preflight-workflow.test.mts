import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'

import { workflowJob } from './player-journeys-fixtures.mjs'

function read(file: string): string {
  return readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8')
}

const qualification = read('.github/workflows/qualify-lot.yml')

it('requires a green exact-revision preflight before running the qualification suites', () => {
  const preflight = workflowJob(qualification, 'preflight')
  const suites = workflowJob(qualification, 'suites')
  const short = read('.github/workflows/preflight-lot.yml')

  expect(preflight).toContain('head_sha="$GITHUB_SHA"')
  expect(preflight).toContain('status=success')
  expect(preflight).toContain('startswith("preflight/")')
  expect(suites).toContain('needs: preflight')
  expect(suites).toContain('bash tests/quality/qualification-suites.sh')
  expect(read('tests/quality/qualification-suites.sh')).toContain(
    'tests/quality run check:types\n',
  )
  expect(short).toContain('timeout-minutes: 7')
  expect(short).toContain('fail-fast: false')
  expect(short).toContain("branches: ['preflight/**', 'preflight-retry/**']")
})
