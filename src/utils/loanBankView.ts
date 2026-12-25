import { isLotCount } from '../browser/market-exchange.mjs'
import { resourceDescriptors } from '../browser/resources.mjs'
import type {
  LoanBankState,
  MarketState,
} from '../browser/engine/market-schema.mjs'
import type { Language } from '../browser/locale-state.mjs'
import type { LoanDraft, LoanView } from './loanBankView.types'

const INTEREST_PERCENT = 30
const WHOLE_PERCENT = 100

function repaymentOf(principal: number): number {
  return principal + Math.floor((principal * INTEREST_PERCENT) / WHOLE_PERCENT)
}

export function loanBankView(
  { resources, resourceTypes }: MarketState,
  { loan, offers }: LoanBankState,
  { resource, amount }: LoanDraft,
  language: Language,
): LoanView {
  const rows = resourceDescriptors(resources, resourceTypes, language)
  const { format } = new Intl.NumberFormat(language)

  function nameOf(resourceId: number): string {
    return rows.find((entry) => entry.id === resourceId)?.name ?? ''
  }

  const offer =
    offers.find((entry) => String(entry.resource) === resource) ?? offers[0]
  const limit = offer?.limit ?? 0
  const hasDebt = loan !== null && loan.balance > 0

  return {
    debt: hasDebt ? `${format(loan.balance)} ${nameOf(loan.resource)}` : '',
    choices: offers.map((entry) => ({
      value: String(entry.resource),
      label: nameOf(entry.resource),
    })),
    resource: offer ? String(offer.resource) : '',
    limit,
    repayment: isLotCount(amount, limit)
      ? format(repaymentOf(Number(amount)))
      : '',
  }
}
