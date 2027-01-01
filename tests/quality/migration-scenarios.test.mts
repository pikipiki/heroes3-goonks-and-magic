import { expect, test } from 'vitest'

import { scenarioLayout } from './migration-scenarios.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const BATTLE = 'tests/quality/battle-presentation.test.mts'
const RECRUIT = 'tests/quality/recruitment-summary.test.mts'
const BATTLE_DIGEST =
  '071f6f4eeaa2ea4f253c71ddd1f161818dd019bfd8171bca90d166385fdd0bd3'
const RECRUIT_DIGEST =
  '81c1f9da477d9fd14be931c6169d5f53fd978b0a15efd547f550b10aa0fda220'
const LINE_COUNT = 160
const ROWS = Array.from(
  { length: LINE_COUNT },
  (unused, index) => 'expect(' + index + ').toBe(' + index + ');',
)
const SOURCE = ROWS.join('\n')

test('keeps other suites and other revisions intact', () => {
  expect(scenarioLayout(SOURCE, BATTLE, RECRUIT_DIGEST)).toBe(SOURCE)
  expect(scenarioLayout(SOURCE, 'another.mts', BATTLE_DIGEST)).toBe(SOURCE)
})

test.each([
  [BATTLE, BATTLE_DIGEST, 'checkContextualActions', 'checkSceneGeometry'],
  [
    RECRUIT,
    RECRUIT_DIGEST,
    'checkUnavailableRecruitment',
    'checkFreeRecruitment',
  ],
])(
  'requires both calls and every original assertion in %s',
  (target, digest, first, last) => {
    const layout = scenarioLayout(SOURCE, target, digest)
    const call = first + '();'
    const second = last + '();'
    const start = layout.indexOf('function ')
    const statements = layout.slice(0, start)
    const helpers = layout.slice(start).trim().split('function ').slice(1)
    let restored = statements.trim()

    for (const helper of helpers) {
      const [signature, ...body] = helper.trim().split('\n')
      const method = signature?.replace(' {', ';') ?? ''

      restored = restored.replace(method, body.slice(0, -1).join('\n'))
    }

    expect(restored).toBe(SOURCE)
    expect(statements.indexOf(call)).toBeGreaterThanOrEqual(0)
    expect(statements.indexOf(second)).toBeGreaterThan(statements.indexOf(call))
    expect(
      guardedMigrationDifference(layout, layout.replace(call, ''), target),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(layout, layout.replace(second, call), target),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(
        layout,
        layout.replaceAll('toBe(', 'not.toBe('),
        target,
      ),
    ).toBeDefined()
  },
)
