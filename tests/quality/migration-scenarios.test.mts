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
    'mithril-dwelling-levels',
    'checkDwellingLevels(proof)',
    'old.nativeSaveVersion, 918',
    'old.nativeSaveVersion, 919',
  ],
  [
    'mithril-live-levels',
    'checkLiveLevels(p)',
    'legacy.inputVersion, 925',
    'legacy.inputVersion, 926',
  ],
  [
    'mithril-replacement',
    'checkReplacement(p, verifyReport)',
    's.nativeSaveVersion, 924',
    's.nativeSaveVersion, 925',
  ],
  [
    'mithril-site-tiles',
    'checkSiteRewards(p)',
    'markerAfterPurchase, 2',
    'markerAfterPurchase, 3',
  ],
  [
    'mithril-weekly',
    'checkWeekly(d)',
    'legacy.inputSaveVersion, 922',
    'legacy.inputSaveVersion, 923',
  ],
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
    const suite = name.startsWith('mithril-') ? name : 'map-' + name
    const filename = 'era-' + suite + '.test.mts'
    const target = 'tests/' + filename
    const source = new URL(
      './fixtures/original-' + suite + '.txt',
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

test('rejects reversed weekly stock reads and altered reward factors', () => {
  const target = 'tests/era-mithril-weekly.test.mts'
  const original = readFileSync(
    new URL('./fixtures/original-mithril-weekly.txt', import.meta.url),
    'utf8',
  )
  const migrated = readFileSync(
    new URL('../era-mithril-weekly.test.mts', import.meta.url),
    'utf8',
  )
  const first = 'const upgraded = windmill.upgraded[week]'
  const second = 'const baseline = windmill.baseline[week]'
  const reversed = migrated.replace(
    first + '\n    ' + second,
    second + '\n    ' + first,
  )
  const altered = migrated.replace('n * 2', 'n * 3')

  expect(reversed).not.toBe(migrated)
  expect(altered).not.toBe(migrated)
  expect(guardedMigrationDifference(original, reversed, target)).toBeDefined()
  expect(guardedMigrationDifference(original, altered, target)).toBeDefined()
})

test.each([
  ['bridge-erm', 'bloodDragon', 'redDragon'],
  ['source-recruitment-access', 'dwelling17_166.json', 'dwelling17_167.json'],
  [
    'source-recruitment-access',
    'other:unverifiedMummy',
    'tum-era:eraCreature360',
  ],
  [
    'source-recruitment-access',
    'assert.deepEqual(mummy.upgrades',
    'assert.deepEqual(mummy',
  ],

  ['bridge-erm', 'upgrade.erm:1', 'upgrade.erm:2'],
  ['sulfide-source', 'acidBreathDefense', 'poison'],
  ['sulfide-source', "'spell' + id", "'spell' + 1"],
])('preserves %s lookup and error semantics for %s', (suite, token, change) => {
  const filename = 'era-' + suite + '.test'
  const target = 'tests/' + filename + '.mts'
  const original = readFileSync(
    new URL('./fixtures/' + filename + '.txt', import.meta.url),
    'utf8',
  )
  const migrated = readFileSync(
    new URL('../' + filename + '.mts', import.meta.url),
    'utf8',
  )
  const altered = migrated.replace(token, change)

  expect(altered).not.toBe(migrated)
  expect(guardedMigrationDifference(original, migrated, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, altered, target)).toBeDefined()
  expect(
    guardedMigrationDifference(original + ' ', migrated, target),
  ).toBeDefined()
})

test('preserves the ERA report runners and the shield evidence', () => {
  const target = 'tests/quality/scripts-era-reports-100.test.mts'
  const original = readFileSync(
    new URL('./fixtures/reports-ec6b9cd6.txt', import.meta.url),
    'utf8',
  )
  const candidate = readFileSync(
    new URL('./scripts-era-reports-100.test.mts', import.meta.url),
    'utf8',
  )
  const digest =
    'ec6b9cd62c096018307d8fea81931f1b7a7d4a6689aa6cbeba5cdfe461ff261d'
  const layout = scenarioLayout(original, target, digest)
  const altered = candidate.replace('withShield = true', 'withShield = false')
  const skipped = candidate.replace(
    'await runScope(tmp, [srcDir, outPath], false)',
    '',
  )

  expect(scenarioLayout(original, target, 'other')).toBe(original)
  expect(altered).not.toBe(candidate)
  expect(skipped).not.toBe(candidate)
  expect(guardedMigrationDifference(layout, candidate, target)).toBeUndefined()
  expect(guardedMigrationDifference(layout, altered, target)).toBeDefined()
  expect(guardedMigrationDifference(layout, skipped, target)).toBeDefined()
})
