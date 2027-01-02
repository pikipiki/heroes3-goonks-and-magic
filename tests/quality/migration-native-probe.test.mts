import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'

import { nativeProbeLayout } from './migration-native-probe.mts'
import { requireFixture } from './node-fixture.mts'
import { guardedMigrationDifference } from './migration-narrowing-guards.mts'

const HEADER = "import fs from 'node:fs';\n"
const TARGET = 'tests/era-source-clone-lifetime.test.mts'
const HELPER = 'function nativeProbe(selector) {}'

test.each([
  ['clone-lifetime', 'selector'],
  ['vampire-clone', 'root, dispatch'],
])(
  'preserves the complete native program, arguments and assertions in %s',
  (suite, inputs) => {
    const path = 'tests/era-source-' + suite + '.test.mts'
    const source = readFileSync(
      new URL('../../' + path, import.meta.url),
      'utf8',
    )
    const start = source.indexOf('`#include')
    const finish = source.indexOf('`', start + 1)
    const template = source.slice(start, finish + 1)
    const write = 'fs.writeFileSync(cpp,'
    const opening = "\ntest('native',()=>{"
    const ending = ');assert(compiler)})'
    const original = HEADER + opening + write + template + ending
    const call = 'nativeProbe(' + inputs + ')'
    const builder = 'function ' + call + ' {return ' + template + '}'
    const candidate = HEADER + builder + opening + write + call + ending

    expect(
      guardedMigrationDifference(original, candidate, path),
    ).toBeUndefined()
    expect(
      guardedMigrationDifference(
        original,
        candidate.replace('assert(', 'ignored('),
        path,
      ),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(
        original,
        candidate.replace(write + call, write + 'nativeProbe(other)'),
        path,
      ),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(
        original,
        candidate.replace('assert(compiler)', ''),
        path,
      ),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(
        original,
        candidate.replace('return ', 'notify();return '),
        path,
      ),
    ).toBeDefined()
    expect(
      guardedMigrationDifference(original, candidate, 'tests/other.test.mts'),
    ).toBeDefined()
  },
)

test('does not move any other template or statement', () => {
  const other =
    "\ntest('other',()=>{fs.writeFileSync(cpp,`#include <string>`);})"
  const empty = "\ntest('other',()=>{})"

  expect(nativeProbeLayout(HEADER, TARGET, HELPER)).toBe(HEADER)
  expect(nativeProbeLayout(empty, TARGET, HELPER)).toBe(empty)
  expect(nativeProbeLayout(other, TARGET, HELPER)).toBe(other)
  expect(nativeProbeLayout(other, TARGET, other)).toBe(other)
})

test.each([
  ['game-mount', 'lazy: true', 'lazy: false'],
  ['game-mount', 'paths[2]', 'paths[1]'],
  ['game-mount', '[type, payload, callback]', '[type, callback, payload]'],
  ['game-mount', 'requests.at(-1)', 'requests.at(0)'],
  ['game-mount', 'restore()', ''],
  ['game-mount', 'release-mount', 'mount-files'],
  ['era-henchmen-contract', 'return true', 'return false'],
  ['era-henchmen-contract', 'return Number(value)', 'return 1'],
  [
    'era-henchmen-contract',
    'contract.enabled, false',
    'contract.enabled, true',
  ],
  ['era-henchmen-contract', 'assert.match', 'assert.doesNotMatch'],
  ['era-henchmen-contract', 'battleHeroCoefficient', 'battleRandom'],
])('rejects a change in %s at %s', (suite, token, replacement) => {
  const filename = suite + '.test'
  const target = 'tests/' + filename + '.mts'
  const original = readFileSync(
    new URL('./fixtures/' + filename + '.txt', import.meta.url),
    'utf8',
  )
  const migrated = readFileSync(
    new URL('../' + filename + '.mts', import.meta.url),
    'utf8',
  )
  const altered = migrated.replace(token, replacement)

  expect(altered).not.toBe(migrated)
  expect(guardedMigrationDifference(original, migrated, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, altered, target)).toBeDefined()
  expect(
    guardedMigrationDifference(original + ' ', migrated, target),
  ).toBeDefined()
  expect(guardedMigrationDifference(original, original, target)).toBeUndefined()
})

test('keeps the original settings and rejects unconverted values', () => {
  const settings = { henchmen: { settings: { banner: true, aiPercent: 20 } } }
  const malformed = { henchmen: { settings: { banner: 'TRUE' } } }

  expect(requireFixture(settings, 'henchmenConfiguration')).toBe(settings)
  expect(() => requireFixture(malformed, 'henchmenConfiguration')).toThrow()
})

test.each([
  ['era-dwelling-closure', 'checkDwellingHealth(defs)', ''],
  ['era-dwelling-closure', 'result.actors, 44', 'result.actors, 43'],
  ['era-dwelling-closure', 'active.length, 1', 'active.length, 2'],
  [
    'era-dwelling-closure',
    'closureActor(review.actors, 305)',
    'closureActor(review.actors, 325)',
  ],
  ['era-dwelling-closure', "'dwellingSpells'", "'dwellingActors'"],
  [
    'era-dwelling-closure',
    'sourceGhost325Healing(40000,10,0,1,100,1,150)==10',
    'sourceGhost325Healing(40000,10,0,1,100,1,150)==1',
  ],
  ['town-building-layout', 'packed[j]', 'packed[i]'],
  ['town-building-layout', 'b.hit.w >= 44', 'b.hit.w >= 43'],
  ['town-building-layout', 'x.id === b.id', 'x.id !== b.id'],
  ['town-building-layout', 'required(b.labelHeight,', 'required(b.h,'],
  ['era-bridge-legacy-wog-dwellings', 'checkDwellingReview(result)', ''],
  [
    'era-bridge-legacy-wog-dwellings',
    'result.compiled.length, 5',
    'result.compiled.length, 4',
  ],
  [
    'era-bridge-legacy-wog-dwellings',
    'x.byteIdentical &&',
    'x.byteIdentical ||',
  ],
  [
    'era-bridge-legacy-wog-dwellings',
    'MISSING_LEGACY_WOG_PROOF',
    'UNRESOLVED_CREATURE',
  ],
  ['era-bridge-legacy-wog-dwellings', '80, 83, 84, 86, 88', '80, 83, 84, 86'],
  [
    'era-bridge-legacy-wog-dwellings',
    'result.files.get(c.config)',
    'imported.files.get(c.config)',
  ],
  ['turn-push', 'startTurnWorker(scope, listeners, notifications, opened)', ''],
  ['wog-priority-port', 'b.val, 50', 'b.val, 51'],
  ['wog-priority-port', 'r.guards.length', 'r.guards'],
  ['wog-priority-port', 'hitPoints, 750', 'hitPoints, 751'],
  ['wog-priority-port', '25,10)==27', '25,10)==26'],
  ['turn-push', 'turn.tag', 'turn.icon'],
  ['turn-push', 'notificationclick', 'push'],
  ['turn-push', 'await Promise.all(pending)', ''],
  ['era-town-banners', 'checkBannerControls(p)', ''],
  ['era-town-banners', 'legacyInput, 937', 'legacyInput, 938'],
  ['era-town-banners', 'readerVersion, 937', 'readerVersion, 938'],
  ['era-source-xp-ledger', 'sourceOrdinal++', 'sourceOrdinal--'],
  ['era-source-xp-ledger', 'sourceSlot = 0', 'sourceSlot = 1'],
  ['era-source-xp-ledger', 'experienceRanks', 'admittedXp'],
  ['era-source-xp-ledger', '...rows, duplicate', '...rows'],
  ['era-source-xp-admission', 'chances[0] = 100', 'chances[0] = 0'],
  [
    'era-source-xp-admission',
    'admittedRows.length, 40',
    'admittedRows.length, 39',
  ],
  ['era-source-xp-admission', 'required(b[key]', 'required(a[key]'],
  ['era-source-xp-admission', '261:J:45', '261:p:52'],
  ['mithril-resources', 'rows[7]', 'rows[6]'],
  ['mithril-resources', 'original-mithril.png', 'wrong.png'],
  ['mithril-resources', '1250000', '1250001'],
  ['mithril-resources', 'resourceModule', 'zeusCreature'],
  ['adventure-objects', 'power.limiters', 'ballista.limiter'],
  ['adventure-objects', '143-obj', '142-obj'],
  ['adventure-objects', 'b.val !== 0', 'b.val === 0'],
  ['adventure-objects', 'limiter.resources.gold', 'resources.gold'],
  ['era-guardian-zeus-import', 'checkZeusTraits(c)', ''],
  ['era-guardian-zeus-import', 'tower.creatures[6]', 'tower.creatures[5]'],
  ['era-guardian-zeus-import', 'source-p57-v1', 'source-p57-v2'],
  ['era-guardian-zeus-import', 'mod.json', 'mod.candidate.json'],
  [
    'era-guardian-zeus-import',
    'creature.abilities.king3.val, 3',
    'creature.abilities.king3.val, 2',
  ],
  ['era-guardian-zeus-import', 'experienceCompiler', 'zeusCreature'],
  ['era-primordial-source', 'checkStatBonuses(result)', ''],
  ['era-primordial-source', 'creatureDamageMax', 'creatureDamageMin'],
  ['era-primordial-source', '18, 20', '18, 21'],
  ['era-commander-experience-native', 'checkFactions(p)', ''],
  ['era-commander-experience-native', 'type < 9', 'type < 8'],
  ['era-commander-experience-native', 'type ? 4 : 5', 'type ? 5 : 4'],
  [
    'era-commander-experience-native',
    'assertNativeSourceBindings(p.sourceBindings)',
    '',
  ],
  [
    'era-commander-experience-native',
    'required(proof.reports',
    'required(p.reports',
  ],
  ['eye278-contract', 'val: -3', 'val: 3'],
  ['eye278-contract', 'assert(!admitted', 'assert(admitted'],
  ['eye278-contract', 'mutate(bad)', ''],
  ['era-native-closed-dataset', 'shots, 12', 'shots, 11'],
  ['era-native-closed-dataset', 'checkAssets(report, outputRoot)', ''],
  ['era-native-closed-dataset', 'asset.sha256', 'asset.path'],
  [
    'era-native-closed-dataset',
    'report.activationReady, false',
    'report.activationReady, true',
  ],
])('rejects a change in %s at %s', (suite, token, replacement) => {
  const filename = suite + '.test'
  const root =
    suite === 'eye278-contract' ? 'scripts/era-bridge/artifacts/' : 'tests/'
  const target = root + filename + '.mts'
  const original = readFileSync(
    new URL('./fixtures/' + filename + '.txt', import.meta.url),
    'utf8',
  )
  const migrated = readFileSync(
    new URL('../../' + target, import.meta.url),
    'utf8',
  )
  const altered = migrated.replace(token, replacement)

  expect(altered).not.toBe(migrated)
  expect(guardedMigrationDifference(original, migrated, target)).toBeUndefined()
  expect(guardedMigrationDifference(original, altered, target)).toBeDefined()
  expect(
    guardedMigrationDifference(original + ' ', migrated, target),
  ).toBeDefined()
  expect(guardedMigrationDifference(original, original, target)).toBeUndefined()
})

test('rejects missing source pins and malformed creature definitions', () => {
  expect(() => requireFixture({ sha256: [] }, 'eyeSourcePins')).toThrow()
  expect(() =>
    requireFixture({ abilities: { bonus: { type: 1 } } }, 'closedDefinition'),
  ).toThrow()
})
