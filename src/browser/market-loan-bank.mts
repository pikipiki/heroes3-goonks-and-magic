import { marketOrders } from './engine/town-orders.mjs'
import { getLanguage } from './locale-state.mjs'
import { required } from './required-value.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'

interface Loan {
  readonly resource: number
  readonly balance: number
}

interface LoanOffer {
  readonly resource: number
  readonly limit: number
}

interface MarketState {
  readonly turn?: boolean
  readonly loanBank: {
    readonly loan?: Loan | null
    readonly offers: readonly LoanOffer[]
  }
}

interface MarketResource {
  readonly id: number
  readonly name?: string
}

type MarketCommand = (action: number, resource: number, amount: number) => void
type ResourceName = (resourceId: number) => string

const copy = {
  en: {
    title: 'Loan bank',
    resource: 'Resource',
    amount: 'Amount',
    borrow: 'Borrow',
    back: 'Market',
    close: 'Close marketplace',
    debt: 'Remaining debt',
    due: 'Total repayment',
    terms:
      '30% interest. Half of the available resource goes toward the debt each day.',
  },
  fr: {
    title: 'Banque de prêts',
    resource: 'Ressource',
    amount: 'Montant',
    borrow: 'Emprunter',
    back: 'Marché',
    close: 'Fermer le marché',
    debt: 'Dette restante',
    due: 'Total à rembourser',
    terms:
      '30 % d’intérêt. Chaque jour, la moitié de la ressource disponible rembourse la dette.',
  },
}

const elementIn = <Kind extends Element>(parent: Element, selector: string) =>
  required(parent.querySelector<Kind>(selector), `loan bank ${selector}`)

export function marketBankTitle() {
  return copy[getLanguage()].title
}

function bankMarkup(outstanding: boolean) {
  const text = copy[getLanguage()]
  const body = outstanding
    ? '<p role="status" data-loan-balance></p>'
    : `<form class="loan-bank__form" data-loan-form><label>${text.resource}<select name="resource"></select></label><label>${text.amount}<input name="amount" type="number" min="1" inputmode="numeric" required></label><output aria-live="polite"></output><button type="submit" class="primary">${text.borrow}</button></form>`

  return `<header class="market-header"><h2 id="market-title">${text.title}</h2><button type="button" data-market="close" aria-label="${text.close}">×</button></header><section class="loan-bank__body"><p>${text.terms}</p>${body}</section><footer class="market-view-actions"><button type="button" data-market="loan-back">${text.back}</button></footer>`
}

function fillOffers(
  selector: HTMLSelectElement,
  offers: readonly LoanOffer[],
  resourceName: ResourceName,
) {
  for (const offer of offers) {
    const option = document.createElement('option')
    option.value = String(offer.resource)
    option.textContent = resourceName(offer.resource)
    selector.append(option)
  }
}

function bindLoanForm(
  form: HTMLFormElement,
  state: MarketState,
  resourceName: ResourceName,
  command: MarketCommand,
) {
  const { offers } = state.loanBank
  const text = copy[getLanguage()]
  const number = new Intl.NumberFormat(getLanguage())
  const selector = elementIn<HTMLSelectElement>(form, 'select[name=resource]')
  const amount = elementIn<HTMLInputElement>(form, 'input[name=amount]')
  const output = elementIn(form, 'output')
  const submit = elementIn<HTMLButtonElement>(form, 'button')
  fillOffers(selector, offers, resourceName)
  amount.value = '1'

  const renderTerms = () => {
    const offer = offers.find((row) => row.resource === Number(selector.value))
    amount.max = String(offer?.limit ?? 0)
    const principal = amount.valueAsNumber
    const valid =
      Number.isInteger(principal) &&
      principal >= 1 &&
      principal <= Number(amount.max)
    submit.disabled = !state.turn || !valid
    const total = principal + Math.floor((principal * 30) / 100)
    output.textContent = valid ? `${text.due} ${number.format(total)}` : ''
  }

  form.addEventListener('change', renderTerms)
  form.addEventListener('input', renderTerms)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (!submit.disabled)
      marketOrders.borrow(command, Number(selector.value), amount.valueAsNumber)
  })
  renderTerms()
}

export function renderLoanBank(
  panel: Element,
  state: MarketState,
  resources: readonly MarketResource[],
  command: MarketCommand,
) {
  const { loan } = state.loanBank
  const number = new Intl.NumberFormat(getLanguage())
  const debt = loan && loan.balance > 0 ? loan : null

  const resourceName = (resourceId: number) =>
    resources.find((resource) => resource.id === resourceId)?.name ?? ''

  renderMarkup(panel, bankMarkup(debt !== null))
  if (debt)
    elementIn(panel, '[data-loan-balance]').textContent =
      `${copy[getLanguage()].debt} ${number.format(debt.balance)} ${resourceName(debt.resource)}`
  else
    bindLoanForm(
      elementIn<HTMLFormElement>(panel, '[data-loan-form]'),
      state,
      resourceName,
      command,
    )

  useScreenComponents(panel)
}
