import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { kingdomComparison } from './kingdomComparison'
import type { MessageKey } from '../i18n/messages'
import type { ComparedKingdoms } from './thievesGuildView.types'

const CHOICE: ComparedKingdoms = {
  guild: {
    players: [{ color: 0 }, { color: 3 }, { color: 5 }],
    rows: [
      { label: 'Towns', ranks: { 0: 1, 3: 2, 5: 3 } },
      { label: 'Gold', ranks: { 0: 3, 3: 1 } },
      { label: 'Heroes', ranks: { 0: 2, 3: 3 } },
      { label: 'Artifacts', ranks: { 0: 1 } },
    ],
  },
  color: 0,
  comparison: null,
}

function french(messageKey: MessageKey): string {
  return readMessage(messageKey, 'fr')
}

function english(messageKey: MessageKey): string {
  return readMessage(messageKey, 'en')
}

it('draws every known ranking of one kingdom', () => {
  const { chart, facts, status } = kingdomComparison(CHOICE, french)

  expect(status).toBe(
    '4 classements connus. Les classements inconnus sont omis.',
  )
  expect(facts).toHaveLength(4)
  expect(chart?.series).toHaveLength(1)
  expect(chart?.series[0]).toMatchObject({
    id: 'kingdom-0',
    label: 'Rouge',
    fillArea: true,
  })
  expect(chart?.series[0]?.data).toEqual([3, 1, 2, 3])
})

it('draws only the rankings known for both kingdoms', () => {
  const { chart, facts, kingdoms } = kingdomComparison(
    { ...CHOICE, comparison: 3 },
    english,
  )

  expect(kingdoms.map((kingdom) => kingdom.name)).toEqual(['Red', 'Green'])
  expect(facts).toEqual([
    'Towns: Red 1 ; Green 2',
    'Gold: Red 3 ; Green 1',
    'Heroes: Red 2 ; Green 3',
  ])
  expect(chart?.metrics).toEqual([
    { name: 'Towns', max: 3, min: 0 },
    { name: 'Gold', max: 3, min: 0 },
    { name: 'Heroes', max: 3, min: 0 },
  ])
  expect(chart?.series[1]).toMatchObject({
    color: '#82d7ef',
    fillArea: false,
  })
  expect(chart?.series[1]?.data).toEqual([2, 3, 1])
  expect(chart?.series[1]?.valueFormatter?.(3, { dataIndex: 0 })).toBe('Rank 1')
})

it('lists every fact when fewer than three rankings are known', () => {
  const { chart, facts, status } = kingdomComparison(
    { ...CHOICE, comparison: 5 },
    english,
  )

  expect(chart).toBeNull()
  expect(status).toContain('at least 3 known rankings')
  expect(facts).toEqual([
    'Towns: Red 1 ; Purple 3',
    'Gold: Red 3 ; Purple ?',
    'Heroes: Red 2 ; Purple ?',
    'Artifacts: Red 1 ; Purple ?',
  ])
})

it('compares nothing without a kingdom', () => {
  const empty = kingdomComparison(
    { ...CHOICE, guild: {}, color: null },
    english,
  )

  expect(empty).toMatchObject({ kingdoms: [], facts: [], chart: null })
})
