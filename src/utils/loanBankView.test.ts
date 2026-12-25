import { expect, it } from 'vitest'
import { loanBankView } from './loanBankView'
import type {
  LoanBankState,
  MarketState,
} from '../browser/engine/market-schema.mjs'
import type { LoanDraft, LoanView } from './loanBankView.types'

const GOLD = 6

const MARKET: MarketState = {
  turn: true,
  resources: [20, 0, 10, 0, 0, 0, 25000],
  resourceTypes: [],
  marketQuotes: [],
}

const OFFERS = [
  { resource: 0, limit: 5 },
  { resource: GOLD, limit: 5000 },
]

function viewOf(draft: LoanDraft, bank: Partial<LoanBankState> = {}): LoanView {
  return loanBankView(
    MARKET,
    { loan: null, offers: OFFERS, ...bank },
    draft,
    'en',
  )
}

it('starts with the first offer', () => {
  expect(viewOf({ resource: '', amount: '1' })).toEqual({
    debt: '',
    choices: [
      { value: '0', label: 'Wood' },
      { value: '6', label: 'Gold' },
    ],
    resource: '0',
    limit: 5,
    repayment: '1',
  })
})

it('adds the interest to the chosen amount', () => {
  const view = viewOf({ resource: '6', amount: '1001' })

  expect(view.limit).toBe(5000)
  expect(view.repayment).toBe('1,301')
})

it.each(['0', '5001', '1.5', ''])('refuses an amount of "%s"', (amount) => {
  expect(viewOf({ resource: '6', amount }).repayment).toBe('')
})

it('has nothing to lend without an offer', () => {
  expect(viewOf({ resource: '', amount: '1' }, { offers: [] })).toMatchObject({
    choices: [],
    resource: '',
    limit: 0,
    repayment: '',
  })
})

it('shows the debt until it is paid back', () => {
  const draft = { resource: '', amount: '1' }
  const owed = viewOf(draft, { loan: { resource: GOLD, balance: 1300 } })
  const paid = viewOf(draft, { loan: { resource: GOLD, balance: 0 } })
  const unknown = viewOf(draft, { loan: { resource: 99, balance: 1 } })

  expect(owed.debt).toBe('1,300 Gold')
  expect(paid.debt).toBe('')
  expect(unknown.debt).toBe('1 ')
})
