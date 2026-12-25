import { expect, it } from 'vitest'
import { readMessage } from '../i18n/messages'
import { mithrilView } from './mithrilView'
import type { MithrilOffer } from '../browser/engine/mithril-schema.mjs'
import type { MithrilSession } from '../browser/mithril-enhancements.mjs'
import type { MessageKey } from '../i18n/messages'
import type { MithrilView } from './mithrilView.types'

const mine: MithrilOffer = {
  id: 4,
  name: 'Gold Mine',
  kind: 0,
  choice: 0,
  cost: 4,
  available: true,
  active: false,
  protection: false,
  days: 0,
  x: 1,
  y: 2,
}
const town: MithrilOffer = { ...mine, id: 7, kind: 8, name: 'Castle', cost: 1 }

function translate(messageKey: MessageKey): string {
  return readMessage(messageKey, 'en')
}

function viewOf(
  offers: readonly MithrilOffer[],
  changes: Partial<MithrilSession> = {},
): MithrilView {
  const session: MithrilSession = {
    panel: {
      turn: true,
      mithrilEnabled: true,
      mithril: { revision: 1, amount: 9, offers: [...offers] },
    },
    pending: false,
    pricesOpen: false,
    selectedTerrains: {},
    ...changes,
  }

  return mithrilView(session, translate)
}

it('lets the engine decide which sites can be improved', () => {
  const { offers, total } = viewOf([mine, { ...mine, available: false }])

  expect(total).toBe('9 Mithril')
  expect(offers?.map(({ canPurchase }) => canPurchase)).toEqual([true, false])
  expect(offers?.[0]).toMatchObject({
    place: '(1, 2)',
    effect: 'Double production for 7 days',
    details: [],
    purchaseLabel: 'Enhance · 4 Mithril',
  })
})

it('locks every site during a purchase or the turn of another player', () => {
  const waiting = viewOf([mine], { pending: true })
  const otherTurn = viewOf([], {
    panel: {
      mithrilEnabled: true,
      mithril: { revision: 1, amount: 0, offers: [mine] },
    },
  })

  expect(waiting.offers?.[0]?.canPurchase).toBe(false)
  expect(otherTurn.offers?.[0]?.isLocked).toBe(true)
})

it('describes the income, the protection and the creatures of a site', () => {
  const income = { dailyIncome: 2, resource: 'Ore' }
  const { offers } = viewOf([
    { ...mine, ...income, protection: true, incomePercent: 70 },
    { ...mine, ...income, incomePercent: 100 },
    { ...mine, dailyIncome: 3 },
    { ...mine, kind: 1, upgrade: 'Halberdiers' },
    { ...mine, kind: 1, upgrades: ['Halberdiers', 'Marksmen'] },
    { ...mine, kind: 4, current: 'Magic Arrow' },
    { ...mine, kind: 99 },
  ])

  expect(offers?.map(({ effect }) => effect)).toEqual([
    'Protect against the next weekly resource change',
    'Double production for 7 days',
    'Double production for 7 days',
    'Upgrade creatures · Halberdiers',
    'Upgrade creatures · Halberdiers, Marksmen',
    'Change the offered spell',
    '',
  ])
  expect(offers?.map(({ details }) => details)).toEqual([
    ['2 Ore / day · Before income handicap (70 %)'],
    ['2 Ore / day'],
    ['3  / day'],
    [],
    [],
    ['Current : Magic Arrow'],
    [],
  ])
})

it('shows how long an improved site stays improved', () => {
  const { offers } = viewOf([
    { ...mine, active: true, days: 5 },
    { ...mine, active: true },
  ])

  expect(offers?.map(({ status }) => status)).toEqual([
    '5 days remaining',
    'Enhanced',
  ])
})

it('gathers the nine terrains of a town in one site', () => {
  const terrains = Array.from({ length: 9 }, (_entry, choice) => ({
    ...town,
    choice,
    cost: choice + 1,
  }))
  const first = viewOf(terrains).offers
  const chosen = viewOf(terrains, { selectedTerrains: { 7: 8 } }).offers

  expect(first).toHaveLength(1)
  expect(first?.[0]?.effect).toBe('Magical siege terrain · Holy Ground')
  expect(chosen?.[0]?.terrain).toMatchObject({ value: '8' })
  expect(chosen?.[0]?.terrain?.choices).toHaveLength(9)
  expect(chosen?.[0]?.purchaseLabel).toBe('Enhance · 9 Mithril')
})

it('shows the information of the engine when it sends some', () => {
  const mithril = { revision: 1, amount: 9 }
  const withPrices = viewOf([], {
    panel: {
      mithril: {
        ...mithril,
        information: { total: 'You have 9 Mithril', prices: ['Mine: 1'] },
      },
    },
  })
  const withoutPrices = viewOf([], {
    panel: { mithril: { ...mithril, information: { total: '9 bars' } } },
  })

  expect(withPrices).toMatchObject({
    total: 'You have 9 Mithril',
    prices: { title: '', help: '', rows: ['Mine: 1'] },
    offers: null,
  })
  expect(withoutPrices.prices).toBeNull()
})
