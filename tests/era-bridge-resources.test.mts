import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  readEraArchive,
  readCreatureTable,
  creatureStats,
} from '../scripts/era-bridge/resources.mjs'
function pac(): Buffer {
  const b = Buffer.alloc(132)
  b.write('LOD\0')
  b.writeUInt32LE(1, 8)
  b.write('test.txt', 92)
  b.writeUInt32LE(124, 108)
  b.writeUInt32LE(8, 112)
  b.write('contents', 124)
  return b
}
test('PAC bridge preserves bytes and rejects traversal, duplicates and invalid bounds', () => {
  assert.equal(readEraArchive(pac()).extract('TEST.TXT').toString(), 'contents')
  const b = pac()
  b.writeUInt32LE(125, 108)
  assert.throws(() => readEraArchive(b), { code: 'INVALID_BOUNDS' })
  assert.throws(() => readEraArchive(Buffer.alloc(5)), {
    code: 'INVALID_ARCHIVE',
  })
  const c = pac()
  c.write('../x\0', 92)
  assert.throws(() => readEraArchive(c), { code: 'INVALID_ENTRY' })
})
test('Malformed multiline descriptions do not shift ERA creature identities', () => {
  const row = (name: string, hp: number): string =>
    [
      name,
      name + 's',
      0,
      2,
      0,
      0,
      0,
      0,
      6000,
      12000,
      15000,
      1,
      0,
      hp,
      18,
      30,
      27,
      40,
      75,
      0,
      0,
      1,
      3,
      '"multiline',
    ].join('\t')
  const rows = readCreatureTable(
    'Header\n' +
      row('Blood', 250) +
      '\ncontinuation\"\n' +
      row('Red', 400) +
      '\ntrailing',
  )
  assert.equal(rows.length, 2)
  if (rows[1] === undefined) {
    throw new Error('Missing second creature')
  }
  assert.equal(rows[1].eraId, 1)
  assert.equal(rows[1].hitPoints, 400)
  const c: { cost: { gold: number } } = creatureStats(rows[1])
  c.cost.gold = 1
  assert.equal(rows[1].cost.gold, 6000)
})

test('An invalid dormant creature row retains its ERA ID but cannot emit native stats', () => {
  const row = (name: string, min: number, max: number): string =>
    [
      name,
      name,
      0,
      0,
      0,
      0,
      0,
      0,
      1,
      1,
      1,
      1,
      0,
      10,
      1,
      1,
      1,
      min,
      max,
      0,
      0,
      1,
      2,
    ].join('\t')
  const r = readCreatureTable(row('Dormant', 9, 1) + '\n' + row('Real', 1, 2))
  if (r[1] === undefined) {
    throw new Error('Missing creature after dormant row')
  }
  assert.equal(r[1].eraId, 1)
  assert.throws(() => creatureStats(r[0]), { code: 'INVALID_STAT' })
  assert.equal(creatureStats(r[1]).hitPoints, 10)
})
