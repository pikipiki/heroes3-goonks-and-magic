import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { recruitmentHallView } from './recruitmentHallView'
import type { HallScreenState } from '../browser/recruitment-hall-state.types.mjs'
import type { HallUnit } from '../browser/recruitment-stock.mjs'
import type { MessageKey } from '../i18n/messages'
import type { HallPurchaseView } from './recruitmentHallView.types'

const PIKEMAN: HallUnit = {
  id: 1,
  level: 0,
  name: 'Pikeman',
  built: true,
  count: 5,
  cost: [100],
}

const HALL: HallScreenState = {
  hall: { turn: true, resources: [500], armies: [], buildings: [] },
  families: [{ level: 0, variants: [PIKEMAN] }],
  selectedId: PIKEMAN.id,
  amount: 2,
  typed: null,
  pending: false,
}

function translate(messageKey: MessageKey): string {
  return readMessage(messageKey, 'en')
}

function purchaseOf(
  unit: Partial<HallUnit>,
  screen: Partial<HallScreenState> = {},
): HallPurchaseView | undefined {
  const families = [{ level: 0, variants: [{ ...PIKEMAN, ...unit }] }]

  return recruitmentHallView({ ...HALL, families, ...screen }, translate).offer
    ?.purchase
}

it('gives the first reason that refuses a purchase', () => {
  const { hall } = HALL
  const full = { ...hall, armies: [{ slots: [{ id: 9 }] }] }

  expect(purchaseOf({})?.label).toBe('Recruit 2')
  expect(purchaseOf({}, { pending: true })).toMatchObject({
    label: 'Recruiting…',
    disabled: true,
  })
  expect(purchaseOf({}, { hall: { ...hall, turn: false } })?.label).toBe(
    'Available on your turn',
  )
  expect(purchaseOf({ built: false })?.label).toBe('Dwelling required')
  expect(purchaseOf({}, { hall: full })?.label).toBe('Garrison full')
  expect(purchaseOf({ count: 0 })?.label).toBe('Sold out')
  expect(purchaseOf({}, { hall: { ...hall, resources: [] } })?.label).toBe(
    'Not enough resources',
  )
})

it('describes a creature sent without its details', () => {
  const families = [{ level: 2, variants: [{ id: 1, level: 2 }] }]
  const { families: shown, offer } = recruitmentHallView(
    { ...HALL, families, amount: 0 },
    translate,
  )

  expect(shown).toMatchObject([
    {
      title: 'Tier 3',
      stock: '0 available',
      forms: [{ name: '', label: ', form I, locked', cost: [] }],
    },
  ])
  expect(offer).toMatchObject({
    name: '',
    price: { cost: [], quantity: 1 },
    quantity: { shown: '0', maximum: 0, blocked: true },
  })
  expect(offer?.stats.map(({ value }) => value)).toEqual([
    '0',
    '0',
    '0–0',
    '0',
    '0',
  ])
})
