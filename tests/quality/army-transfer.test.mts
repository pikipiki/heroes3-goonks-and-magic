import { describe, expect, test } from 'vitest'
import { bulkTransferSummary } from '../../web/army-transfer.mjs'

const stack: (
  creatureId: number,
  count: number,
) => { id: number; count: number } = (creatureId, count) => ({
  id: creatureId,
  count,
})

const source = { id: 15, needsLastStack: true, slots: [stack(30, 8)] }
const emptyTransfer = { count: 0, keepsOne: false, blocked: false }

describe('bulk transfer estimates', () => {
  test.each([
    [undefined, { id: 16 }],
    [source, undefined],
    [source, { id: source.id }],
    [{ id: 15, needsLastStack: true }, { id: 16 }],
    [{ id: 15, slots: [null, stack(30, 0), stack(31, -1)] }, { id: 16 }],
  ])(
    'leaves absent, self or empty transfers idle',
    (
      from: Parameters<typeof bulkTransferSummary>[0],
      toArmy: Parameters<typeof bulkTransferSummary>[1],
    ) => {
      expect(bulkTransferSummary(from, toArmy)).toEqual(emptyTransfer)
    },
  )

  test('moves the whole stack out of a garrison and keeps one with a hero', () => {
    expect(
      bulkTransferSummary({ ...source, needsLastStack: false }, { id: 16 }),
    ).toEqual({ count: 8, keepsOne: false, blocked: false })
    expect(bulkTransferSummary(source, { id: 16 })).toEqual({
      count: 7,
      keepsOne: true,
      blocked: false,
    })
    expect(
      bulkTransferSummary({ ...source, slots: [stack(30, 1)] }, { id: 16 }),
    ).toEqual({ count: 0, keepsOne: true, blocked: false })
  })

  test('counts occupied types once and leaves unmatched creatures in the source', () => {
    const from = {
      ...source,
      slots: [stack(30, 1), stack(40, 4), stack(40, 2), stack(41, 5)],
    }
    const toArmy: {
      id: number
      slots: Array<{ id: number; count: number } | null>
    } = {
      id: 16,
      slots: [30, 31, 32, 33, 34, 35, 35].map((creatureId) =>
        stack(creatureId, 20),
      ),
    }

    toArmy.slots.push(stack(39, 0), null)

    const before = structuredClone({ from, toArmy })

    expect(bulkTransferSummary(from, toArmy)).toEqual({
      count: 7,
      blocked: true,
      keepsOne: false,
    })
    expect({ from, toArmy }).toEqual(before)
  })
})
