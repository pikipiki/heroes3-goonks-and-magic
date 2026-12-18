import { getLanguage } from './locale-state.mjs'
import { renderMarkup, useScreenComponents } from './ui/material-components.mjs'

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

export function marketBankTitle() {
  return copy[getLanguage()].title
}

export function renderLoanBank(panel, state, resources, command) {
  const text = copy[getLanguage()]
  const { loan, offers } = state.loanBank
  const outstanding = loan?.balance > 0
  const number = new Intl.NumberFormat(getLanguage())
  const resourceName = (resourceId) =>
    resources.find((resource) => resource.id === resourceId)?.name ?? ''
  renderMarkup(
    panel,
    `<header class="market-header"><h2 id="market-title">${text.title}</h2><button type="button" data-market="close" aria-label="${text.close}">×</button></header><section class="loan-bank__body"><p>${text.terms}</p>${outstanding ? '<p role="status" data-loan-balance></p>' : `<form class="loan-bank__form" data-loan-form><label>${text.resource}<select name="resource"></select></label><label>${text.amount}<input name="amount" type="number" min="1" inputmode="numeric" required></label><output aria-live="polite"></output><button type="submit" class="primary">${text.borrow}</button></form>`}</section><footer class="market-view-actions"><button type="button" data-market="loan-back">${text.back}</button></footer>`,
  )
  if (outstanding) {
    panel.querySelector('[data-loan-balance]').textContent =
      `${text.debt} ${number.format(loan.balance)} ${resourceName(loan.resource)}`
    useScreenComponents(panel)
    return
  }

  const form = panel.querySelector('[data-loan-form]')
  const selector = form.elements.namedItem('resource')
  const amount = form.elements.namedItem('amount')
  const output = form.querySelector('output')
  const submit = form.querySelector('button')
  for (const offer of offers) {
    const option = document.createElement('option')
    option.value = offer.resource
    option.textContent = resourceName(offer.resource)
    selector.append(option)
  }
  amount.value = '1'
  const renderTerms = () => {
    const offer = offers.find((row) => row.resource === Number(selector.value))
    amount.max = offer?.limit ?? 0
    const principal = amount.valueAsNumber
    const valid =
      Number.isInteger(principal) &&
      principal >= 1 &&
      principal <= Number(amount.max)
    submit.disabled = !state.turn || !valid
    output.textContent = valid
      ? `${text.due} ${number.format(principal + Math.floor((principal * 30) / 100))}`
      : ''
  }
  form.addEventListener('change', renderTerms)
  form.addEventListener('input', renderTerms)
  form.addEventListener('submit', (event) => {
    event.preventDefault()
    if (!submit.disabled) {
      command(115, Number(selector.value), amount.valueAsNumber)
    }
  })
  renderTerms()
  useScreenComponents(panel)
}
