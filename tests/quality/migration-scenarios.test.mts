import { readFileSync } from 'node:fs'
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

const MAP_SUITES = [
  [
    'grounded-fliers',
    'checkFlightControls(proof)',
    'rejection.futureVersion, 917',
    'rejection.futureVersion, 918',
  ],
  [
    'double-artifacts',
    'checkPickupScenarios(p)',
    'markerAfter, 7',
    'markerAfter, 8',
  ],
  [
    'level-artifacts',
    'checkLevelRewards(p)',
    'legacy.legacyInput, 936',
    'legacy.legacyInput, 937',
  ],
  [
    'grails-native',
    'checkGrailReports(proof, sha)',
    's.firstStock, 14',
    's.firstStock, 15',
  ],
  [
    'inverted-speeds',
    'checkSpeedControls(proof)',
    'rejected.futureVersion, 918',
    'rejected.futureVersion, 919',
  ],
  [
    'darkness',
    'checkDarknessControls(p)',
    'legacy.legacyInput, 935',
    'legacy.legacyInput, 936',
  ],
  [
    'no-shooting',
    'checkShootingControls(p)',
    'legacyInput, 934',
    'legacyInput, 935',
  ],
  [
    'extra-dwellings',
    'checkSaveControls(proof)',
    'old.active, false',
    'old.active, true',
  ],
  [
    'fortless',
    'checkFortControls(p)',
    'old.futureVersion, 927',
    'old.futureVersion, 926',
  ],
]

test.each(MAP_SUITES)(
  'preserves save assertions and scenario order for %s',
  (name, call, expected, changed) => {
    const filename = 'era-map-' + name + '.test.mts'
    const target = 'tests/' + filename
    const source = new URL(
      './fixtures/original-map-' + name + '.txt',
      import.meta.url,
    )
    const output = new URL('../' + filename, import.meta.url)
    const original = readFileSync(source, 'utf8')
    const migrated = readFileSync(output, 'utf8')
    const altered = migrated.replace(expected, changed)
    const skipped = migrated.replace('test(', 'test.skip(')
    const missing = migrated.replace(call, '')
    const duplicate = migrated.replace(call, call + ';' + call)

    expect(
      guardedMigrationDifference(original, migrated, target),
    ).toBeUndefined()
    expect(
      guardedMigrationDifference(original + ' ', migrated, target),
    ).toBeDefined()
    expect(guardedMigrationDifference(original, altered, target)).toBeDefined()
    expect(guardedMigrationDifference(original, skipped, target)).toBeDefined()
    expect(guardedMigrationDifference(original, missing, target)).toBeDefined()
    expect(
      guardedMigrationDifference(original, duplicate, target),
    ).toBeDefined()
  },
)
