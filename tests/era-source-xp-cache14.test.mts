import test from 'node:test'
import assert from 'node:assert/strict'
import {
  simulateSourceXpCache14,
  sourceXpFindSlot,
} from '../scripts/era-bridge/creatures/source-xp-cache14.mjs'
import { required } from '../src/browser/required-value.mts'
import type {
  ExperienceRow,
  Slot,
} from '../scripts/era-bridge/creatures/source-xp-cache14.mjs'

const r = (
    creature: number,
    code: string,
    modifier: string,
    line: number,
    v = 0,
  ): ExperienceRow => ({
    creature,
    code,
    modifier,
    line,
    values: Array<number>(11).fill(v),
  }),
  sim = (rows: ExperienceRow[]): ReturnType<typeof simulateSourceXpCache14> =>
    simulateSourceXpCache14(rows, { sourceId: 25, zeroBasedLevel: 0 })

test('level defaults precede universal default and actor; source ordinal is not cache slot', () => {
  const a = sim([
    r(-1, 'A', '+', 1),
    r(-1, 'D', '+', 2),
    r(-8, 'H', '%', 3),
    r(25, 'a', '#62', 4),
  ])

  assert.deepEqual(
    a.table.slice(0, 4).map((r) => {
      if (r === null) {
        throw new Error('Empty slot')
      }

      return r.sourceLine
    }),
    [1, 2, 3, 4],
  )

  const actor = required(
    a.trace.find((t) => t.sourceLine === 4),
    'actor',
  )

  assert.equal(actor.slot, 3)
  assert.equal(a.allocatedRecords, 20)
  assert.equal(a.table.length, 14)
})
test('universal default does not replace level code, modifier ignored', () => {
  const a = sim([r(-1, 'H', '+', 1, 1), r(-8, 'H', '%', 2, 50)])

  if (a.table[0] === undefined || a.table[0] === null) {
    throw new Error('Missing record')
  }

  assert.equal(a.table[0].sourceLine, 1)

  const universal = required(
    a.trace.find((t) => t.phase === 'universalDefault'),
    'universal',
  )

  assert.equal(universal.skippedExistingCode, true)
})
test('ADHMSm overwrite first same code ignoring modifier; spell code rows append independently', () => {
  const a = sim([
    r(-1, 'A', '+', 1),
    r(25, 'A', '=', 2),
    r(25, 'a', '#62', 3),
    r(25, 'a', '#21', 4),
    r(25, 'a', '#62', 5),
  ])

  assert.deepEqual(
    a.table.slice(0, 4).map((r) => {
      if (r === null) {
        throw new Error('Empty slot')
      }

      return r.sourceLine
    }),
    [2, 3, 4, 5],
  )

  const replacement = required(
    a.trace.find((t) => t.sourceLine === 2),
    'replacement',
  )

  assert.equal(replacement.overwroteLine, 1)
})
test('first inactive flag is slot sentinel, not code0 or end of first empty gap', () => {
  const table = Array<Slot | null>(14).fill(null)

  table[0] = { active: false, code: 'a', modifier: 62 }
  table[2] = { active: true, code: 'a', modifier: 62 }
  assert.equal(sourceXpFindSlot(table, 'a'), 2)
  assert.equal(sourceXpFindSlot(table, null), 0)
  assert.equal(sourceXpFindSlot(table, 'a', 21), 0)
})
test('14-slot saturation ignores extra rows but later overwrite still succeeds', () => {
  const rows = Array.from({ length: 14 }, (_, i) => r(25, 'a', '#' + i, i + 1))

  rows.push(r(25, 'a', '#62', 15))

  const a = sim(rows)

  assert.equal(a.dropped.length, 1)

  if (a.dropped[0] === undefined) {
    throw new Error('Missing record')
  }

  assert.equal(a.dropped[0].sourceLine, 15)

  const b = sim([r(-1, 'A', '+', 0), ...rows, r(25, 'A', '=', 16)])

  if (b.table[0] === undefined || b.table[0] === null) {
    throw new Error('Missing record')
  }

  assert.equal(b.table[0].sourceLine, 16)
  assert.equal(b.dropped.length, 2)
})
test('source writes unsigned byte modifier and11rank values; does not coalesce100percent or rank0', () => {
  const a = sim([r(25, 'k', '#301', 1, 356)])

  if (a.table[0] === undefined || a.table[0] === null) {
    throw new Error('Missing record')
  }

  assert.equal(a.table[0].modifier, 45)
  assert.deepEqual(a.table[0].chances, Array<number>(11).fill(100))
})
test('level7 default applies twice but matching codes are not duplicated', () => {
  const a = simulateSourceXpCache14([r(-8, 'H', '%', 1)], {
    sourceId: 25,
    zeroBasedLevel: 7,
  })

  assert.equal(a.table.filter(Boolean).length, 1)
})
test('invalid bounded actor or level refuses undefined default memory', () => {
  assert.throws(() =>
    simulateSourceXpCache14([], { sourceId: 25, zeroBasedLevel: 8 }),
  )
  assert.throws(() =>
    simulateSourceXpCache14([], { sourceId: 1024, zeroBasedLevel: 0 }),
  )
})
