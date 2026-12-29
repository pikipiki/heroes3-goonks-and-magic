import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildInspectGroups,
  compareInspectCreature,
} from '../work/browser-tests/source35-inspect-contract.mjs'
const items = Array.from({ length: 66 }, (_, i) => ({
    eraId: i,
    nativeId: 'core:c' + i,
    status: 'primitive-stat-candidate-not-activated',
    guards: [],
    fields: ['cost.gold'],
  })),
  rows = items.map(() => ({
    hitPoints: 10,
    attack: 2,
    defense: 3,
    speed: 4,
    damage: { min: 1, max: 2 },
    cost: {
      wood: 0,
      mercury: 0,
      ore: 0,
      sulfur: 0,
      crystal: 0,
      gems: 1,
      gold: 100,
    },
    invalidRange: false,
  })),
  plan = {
    schemaVersion: 1,
    summary: { primitiveCandidates: 66, heldIdentities: 8 },
    entries: items,
    patches: Object.fromEntries(
      items.map((x) => [x.nativeId, { cost: { gold: 100 } }]),
    ),
    held: {},
  }
test('66 admitted identities form nine seven-stack groups plus finalthree', () => {
  const groups = buildInspectGroups(plan, rows)
  assert.deepEqual(
    groups.map((x) => x.length),
    [7, 7, 7, 7, 7, 7, 7, 7, 7, 3],
  )
  assert.equal(new Set(groups.flat().map((x) => x.eraId)).size, 66)
})
test('held or duplicate source identities cannot enter fixture', () => {
  const firstEntry = items[0]

  assert.ok(firstEntry)
  assert.throws(() =>
    buildInspectGroups({ ...plan, held: { 'core:c0': {} } }, rows),
  )
  assert.throws(() =>
    buildInspectGroups(
      { ...plan, entries: [...items.slice(0, 65), firstEntry] },
      rows,
    ),
  )
})
test('compares all visible primitives, resourceorder and additionalcosts', () => {
  const item = buildInspectGroups(plan, rows)[0][0]
  assert.deepEqual(
    compareInspectCreature(
      { ...item.expected, cost: [...item.expected.cost, 0] },
      item,
    ),
    [],
  )
  const bad = { ...item.expected, health: 11, cost: [0, 0, 0, 0, 0, 1, 101, 1] }
  assert.deepEqual(
    compareInspectCreature(bad, item).map((x) => x.field),
    ['health', 'cost', 'additional-native-resource-costs'],
  )
})
import {
  buildHeldInspectGroups,
  assessInspectCreature,
} from '../work/browser-tests/source35-inspect-contract.mjs'
test('held baseline batches8 separately and never marks a stat patch', () => {
  const heldEntries = Array.from({ length: 8 }, (_, i) => ({
    eraId: 66 + i,
    nativeId: 'core:h' + i,
    status: 'held-for-semantic-review',
    guards: ['Intrinsic stat bonus unresolved'],
    fields: ['attack'],
    level: { classification: 'semantic level difference' },
  }))
  const mixed = {
      ...plan,
      entries: [...items, ...heldEntries],
      held: Object.fromEntries(
        heldEntries.map((x) => [x.nativeId, { attack: 9 }]),
      ),
    },
    source = [...rows, ...Array.from({ length: 8 }, () => rows[0])],
    groups = buildHeldInspectGroups(mixed, source)
  assert.deepEqual(
    groups.map((x) => x.length),
    [7, 1],
  )
  for (const item of groups.flat()) {
    assert.equal(item.measurementOnly, true)
    assert.deepEqual(item.patchedFields, [])
    assert(item.semanticGuards.length)
  }
  assert.throws(() =>
    buildHeldInspectGroups(
      { ...mixed, patches: { ...plan.patches, 'core:h0': { attack: 9 } } },
      source,
    ),
  )
})
test('required snapshot rejects missing four fields; explicit legacy reports them unobserved', () => {
  const item = buildInspectGroups(plan, rows)[0][0]
  const legacy = assessInspectCreature(item.expected, item, {
    extended: 'legacy',
  })
  assert.deepEqual(legacy.differences, [])
  assert.deepEqual(legacy.missingExtendedFields, [
    'growth',
    'aiValue',
    'fightValue',
    'shots',
  ])
  assert.equal(legacy.completeExtendedSnapshot, false)
  const required = assessInspectCreature(item.expected, item, {
    extended: 'required',
  })
  assert.equal(required.differences.length, 4)
  assert(
    required.differences.every(
      (x) => x.reason === 'required-native-snapshot-field-missing',
    ),
  )
})
test('extended four fields compare exactsource values, including zero shots', () => {
  const item = {
      ...buildInspectGroups(plan, rows)[0][0],
      sourceStats: { growth: 3, aiValue: 100, fightValue: 80, shots: 0 },
    },
    actual = { ...item.expected, ...item.sourceStats }
  const ok = assessInspectCreature(actual, item, { extended: 'required' })
  assert.equal(ok.completeExtendedSnapshot, true)
  assert.deepEqual(ok.differences, [])
  assert.deepEqual(
    assessInspectCreature({ ...actual, shots: 12 }, item, {
      extended: 'required',
    }).differences,
    [{ field: 'shots', source: 0, native: 12 }],
  )
  assert.throws(() =>
    assessInspectCreature(actual, item, { extended: 'guess' }),
  )
})
