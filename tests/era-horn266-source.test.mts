import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SOURCE_FANGARM263,
  FANGARM263_ROWS,
  assertFangarm263Source,
  horn266SummonedCount,
  horn266SurvivingGain,
  horn266ArmySlot,
} from '../scripts/era-bridge/horn266/contracts.mjs'
interface Horn266Row {
  creature: number
  code: string | readonly unknown[] | undefined
  modifier: string | readonly unknown[] | undefined
  values: string | readonly unknown[] | undefined
}
interface Horn266RowArray extends Array<Horn266Row> {
  3: Horn266Row
}
declare function structuredClone(value: Horn266Row[]): Horn266RowArray
const cfg: string = 'Flags=1042\r\nLevel=4\r\nRetaliations=110\r\n',
  rows: Horn266Row[] = FANGARM263_ROWS.map(
    ([code, modifier, values]): Horn266Row => ({
      creature: 263,
      code,
      modifier,
      values,
    }),
  )
test('Fangarm behavior follows data100 at every rank, not obsolete3% comment', (): void => {
  const contract = assertFangarm263Source(cfg, rows)
  assert.equal(contract.contract, SOURCE_FANGARM263)
  assert.equal(contract.totalRetaliations, 110)
  assert.equal(contract.hypnotize.mastery, 2)
  assert.deepEqual(contract.hypnotize.chanceByRank, Array(11).fill(100))
  const altered: Horn266RowArray = structuredClone(rows)
  altered[3].values = Array.from({ length: 11 }, (_, i): number => i * 3)
  assert.throws((): unknown => assertFangarm263Source(cfg, altered))
  assert.throws((): unknown =>
    assertFangarm263Source(cfg.replace('110', '255'), rows),
  )
})
test('Horn count obeys original stack cap, living/body gates, signed32 product and side limit', (): void => {
  const base = {
    originalCount: 10,
    currentCount: 0,
    targetHp: 50,
    fangarmHp: 50,
    living: true,
    isFangarm: false,
    sideStackCount: 20,
    equipped: true,
  }
  assert.equal(horn266SummonedCount(base), 5)
  assert.equal(horn266SummonedCount({ ...base, targetHp: 10 }), 2)
  assert.equal(horn266SummonedCount({ ...base, originalCount: 3 }), 1)
  assert.equal(
    horn266SummonedCount({ ...base, originalCount: 1, targetHp: 10000 }),
    0,
  )
  for (const change of [
    { originalCount: 0 },
    { currentCount: 1 },
    { living: false },
    { isFangarm: true },
    { equipped: false },
    { sideStackCount: 21 },
  ])
    assert.equal(horn266SummonedCount({ ...base, ...change }), 0)
  assert.equal(
    horn266SummonedCount({ ...base, originalCount: 2147483647, targetHp: 50 }),
    0,
    'Win32 product wraps negative; no invented huge summon',
  )
})
test('Postbattle gain counts every Fangarm positive delta, and chooses existing stack before an empty slot', (): void => {
  assert.equal(
    horn266SurvivingGain([
      { creatureId: 263, originalCount: 0, currentCount: 7 },
      { creatureId: 263, originalCount: 9, currentCount: 3 },
      { creatureId: 263, originalCount: 4, currentCount: 6 },
      { creatureId: 264, originalCount: 0, currentCount: 90 },
    ]),
    9,
  )
  assert.equal(
    horn266SurvivingGain([
      { creatureId: 263, originalCount: 0, currentCount: 2147483647 },
      { creatureId: 263, originalCount: 0, currentCount: 1 },
    ]),
    0,
    'Signed source accumulator overflow cannot become a positive gain',
  )
  assert.equal(
    horn266ArmySlot([null, { creatureId: 263 }, null, null, null, null, null]),
    1,
  )
  assert.equal(
    horn266ArmySlot([{ creatureId: 1 }, null, null, null, null, null, null]),
    1,
  )
  assert.equal(
    horn266ArmySlot(
      Array.from({ length: 7 }, (): { creatureId: number } => ({
        creatureId: 1,
      })),
    ),
    -1,
  )
})
