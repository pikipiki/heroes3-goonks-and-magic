import test from 'node:test'
import assert from 'node:assert/strict'
import { REVIEWED_SOURCE_XP_ROWS as catalog } from '../scripts/era-bridge/creatures/source-xp-reviewed-rows.mjs'
import {
  SOURCE_XP_ARCHIVE_SHA,
  compileSourceXpLedger,
  validateSourceXpLedger,
  planSourceXpSlots,
  sourceXpSemantics,
  proposeSourceXpMigration,
} from '../scripts/era-bridge/creatures/source-xp-ledger.mjs'
import { required } from '../src/browser/required-value.mts'
import { requireFixture } from './quality/node-fixture.mts'
import type { ExperienceRow } from '../scripts/era-bridge/creatures/source-xp-cache14.mjs'
import type {
  ExperienceLedger,
  LedgerInputs,
  SourceSlot,
} from '../scripts/era-bridge/creatures/source-xp-ledger.mjs'
const rows: ExperienceRow[] = []
for (const id of new Set(catalog.map((r) => r.sourceId))) {
  const group = catalog.filter((r) => r.sourceId === id)
  for (let i = 0; i <= Math.max(...group.map((r) => r.sourceOrdinal)); i++) {
    const r = group.find((r) => r.sourceOrdinal === i)
    rows.push(
      r
        ? {
            creature: id,
            code: r.code,
            modifier: r.modifier,
            values: [...r.chances],
            line: r.sourceLine,
          }
        : {
            creature: id,
            code: 'S',
            modifier: '+',
            values: Array<number>(11).fill(0),
            line: 0,
          },
    )
  }
}
const options = (): LedgerInputs => ({
  archiveSha256: SOURCE_XP_ARCHIVE_SHA,
  sourceRows: structuredClone(rows),
  resolveCreature: (id) => catalog.find((r) => r.sourceId === id)?.nativeId,
  resolveSpell: (id) =>
    catalog.find((r) => Number(r.modifier.slice(1)) === id)?.spell,
})
test('37 reviewed rows are complete, source-pinned and remain disabled', () => {
  const p = compileSourceXpLedger(options())
  assert.equal(p.actors.length, 36)
  assert.equal(p.actors.flatMap((a) => a.rows).length, 37)
  assert.equal(p.enabled, false)
  assert.equal(p.complete, false)
  assert(p.actors.flatMap((a) => a.rows).every((r) => r.sourceSlot === null))
  assert.equal(validateSourceXpLedger(p), true)
})
test('changed source chance, line, identity, duplicate or archive cannot enter ledger', () => {
  for (const mutate of [
    (o) =>
      requireFixture(
        required(
          o.sourceRows.find((r) => r.line),
          'source row',
        ).values,
        'experienceRanks',
      )[10]++,
    (o) =>
      required(
        o.sourceRows.find((r) => r.line),
        'source row',
      ).line++,
    (o) =>
      o.sourceRows.push(
        required(
          o.sourceRows.find((r) => r.line),
          'source row',
        ),
      ),
    (o) => (o.archiveSha256 = 'wrong'),
    (o) => (o.resolveCreature = () => 'goonk:bubu'),
  ] satisfies Array<(entry: LedgerInputs) => unknown>) {
    const o = options()
    mutate(o)
    assert.throws(() => compileSourceXpLedger(o))
  }
})
test('separate code phases, mastery and source power exceptions', () => {
  for (const [c, phase, mastery] of [
    ['p', 'before', 3],
    ['J', 'before', 2],
    ['j', 'before', 1],
    ['a', 'after', 3],
    ['K', 'after', 2],
    ['k', 'after', 1],
  ] satisfies [string, string, number][]) {
    assert.equal(sourceXpSemantics(c, 62).phase, phase)
    assert.equal(sourceXpSemantics(c, 62).mastery, mastery)
    assert.equal(sourceXpSemantics(c, 62).power, 'literal3')
  }
  for (const id of [70, 71, 78, 80])
    assert.equal(sourceXpSemantics('a', id).power, 'literal3')
  assert.equal(
    sourceXpSemantics('a', 60).power,
    'currentActiveCreatureSourceTransform',
  )
})
test('original14-slot group order preserves duplicates, never sorts by spell ID', () => {
  const input: [SourceSlot, ...SourceSlot[]] = [
    { code: 'k', modifier: '#13', sourceSlot: 0 },
    { code: 'K', modifier: '#59', sourceSlot: 2 },
    { code: 'a', modifier: '#62', sourceSlot: 12 },
    { code: 'a', modifier: '#21', sourceSlot: 3 },
    { code: 'J', modifier: '#11', sourceSlot: 4 },
    { code: 'a', modifier: '#21', sourceSlot: 6 },
  ]
  const before = JSON.stringify(input)
  assert.deepEqual(
    planSourceXpSlots(input, 'after').map((r) => r.sourceSlot),
    [3, 6, 12, 2, 0],
  )
  assert.deepEqual(
    planSourceXpSlots(input, 'before').map((r) => r.sourceSlot),
    [4],
  )
  assert.equal(JSON.stringify(input), before)
  assert.throws(() =>
    planSourceXpSlots(
      [{ code: 'a', modifier: '#62', sourceSlot: 14 }],
      'after',
    ),
  )
  assert.throws(() => planSourceXpSlots([...input, input[0]], 'after'))
})
test('activation, false slot provenance, semantic and missing row tampering rejected', () => {
  for (const mutate of [
    (p) => (p.enabled = true),
    (p) => (p.complete = true),
    (p) => (p.actors[0].rows[0].sourceSlot = 0),
    (p) => p.actors[0].rows[0].sourceOrdinal++,
    (p) => (p.actors[0].rows[0].mastery = 0),
    (p) => p.actors.pop(),
  ] satisfies Array<(entry: ExperienceLedger) => unknown>) {
    const p = compileSourceXpLedger(options())
    mutate(p)
    assert.throws(() => validateSourceXpLedger(p))
  }
})
test('migration is proposal-only, preserves source owners, excludes innate and non-exact copies', () => {
  const p = compileSourceXpLedger(options())
  const r = required(
    catalog.find((r) => r.sourceId === 206),
    'unicorn',
  )
  const j = {
    nativeId: r.nativeId,
    file: 'candidate.json',
    jsonKey: 'tumLegendaryUnicorn',
    stackExperienceIndex: 1,
    bonus: { type: 'SPELL_AFTER_ATTACK', subtype: r.spell },
    values: r.chances.slice(1),
  }
  const m = proposeSourceXpMigration(p, {
    legacyRows: rows,
    jsonRows: [j, { ...j, nativeId: 'goonk:bubu' }],
  })
  assert.equal(m.apply, false)
  assert.equal(
    m.proposals.filter((x) => x.action === 'retainExistingSourceOwner').length,
    3,
  )
  assert.equal(
    m.proposals.filter((x) => x.action === 'reviewExactJsonCandidate').length,
    1,
  )
  assert(
    m.proposals
      .filter((x) => x.action === 'proposeRemoveLegacyRow')
      .every((x) => ![231, 254].includes(x.expected.creature)),
  )
  const duplicate = required(
    rows.find((r) => r.line),
    'duplicate',
  )
  assert.throws(() =>
    proposeSourceXpMigration(p, { legacyRows: [...rows, duplicate] }),
  )
  assert.throws(() =>
    proposeSourceXpMigration(p, { legacyRows: rows, jsonRows: [j, j] }),
  )
})
