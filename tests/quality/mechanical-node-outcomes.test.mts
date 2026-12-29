import { expect, test } from 'vitest'

import { sameNodeTestOutcomes } from './mechanical-node-outcomes.mts'

const PASSING_REPORT = `TAP version 13
# Subtest: validates the engine package
ok 1 - validates the engine package
  ---
  duration_ms: 12.30
  type: 'test'
  ...
1..1
# tests 1
# suites 0
# pass 1
# fail 0
# cancelled 0
# skipped 0
# todo 0
# duration_ms 110.2
`

test('ignores Node test timings with the same cases and outcomes', () => {
  const replay = PASSING_REPORT.replace('12.30', '16.10').replace(
    '110.2',
    '120.6',
  )

  expect(sameNodeTestOutcomes(PASSING_REPORT, replay)).toBe(true)
  expect(sameNodeTestOutcomes('', replay)).toBe(false)
  expect(sameNodeTestOutcomes(PASSING_REPORT, '')).toBe(false)
})

test('rejects changed names or a report with failed or missing cases', () => {
  const changed = PASSING_REPORT.replaceAll('engine package', 'engine fixture')
  const failed = PASSING_REPORT.replace('# fail 0', '# fail 1')
  const skipped = PASSING_REPORT.replace('# skipped 0', '# skipped 1')
  const empty = PASSING_REPORT.replace('# tests 1', '# tests 0')

  expect(sameNodeTestOutcomes(PASSING_REPORT, changed)).toBe(false)
  expect(sameNodeTestOutcomes(failed, failed)).toBe(false)
  expect(sameNodeTestOutcomes(skipped, skipped)).toBe(false)
  expect(sameNodeTestOutcomes(empty, empty)).toBe(false)
})
