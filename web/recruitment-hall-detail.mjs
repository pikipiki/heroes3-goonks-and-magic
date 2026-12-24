import { getLanguage } from './locale-state.mjs'
import { bindPress } from './mobile-press.mjs'
import { detailMarkup } from './recruitment-hall-markup.mjs'
import { required } from './required-value.mjs'
import { createUIElement, renderMarkup } from './ui/material-components.mjs'
const shownPrices = new WeakMap()
const find = (root, selector) =>
  required(root.querySelector(selector), selector)
function buildDetail(detail, unit, { stats, adjust }) {
  detail.dataset['unit'] = String(unit.id)
  renderMarkup(detail, detailMarkup(unit, stats(unit)))
  const context = createUIElement('div')
  context.classList.add('hall-purchase-context')
  context.append(find(detail, '.hall-feature'), find(detail, '.hall-quantity'))
  detail.prepend(context)
  const press = (selector, change) =>
    bindPress(find(detail, selector), () => adjust(change))
  press('[data-hall-less]', (amount) => Math.max(0, amount - 1))
  press('[data-hall-more]', (amount, maximum) => Math.min(maximum, amount + 1))
  press('[data-hall-max]', (_amount, maximum) => maximum)
  const input = find(detail, 'input')
  input.addEventListener('input', () =>
    adjust((_amount, maximum) =>
      Math.max(0, Math.min(maximum, Math.floor(Number(input.value) || 0))),
    ),
  )
}
function showPrice(detail, { unit, amount, resourceTypes }, prices) {
  const french = getLanguage() === 'fr'
  const price = find(detail, '.hall-unit-price')
  const isTotal = !!unit.built && amount > 0
  const cost = french ? 'Coût' : 'Cost'
  const markup = `<span>${isTotal ? 'Total' : cost}</span>${prices(unit, isTotal ? amount : 1, resourceTypes)}`
  if (shownPrices.get(price) !== markup) {
    shownPrices.set(price, markup)
    renderMarkup(price, markup)
  }
  const totalLabel = french ? 'Coût total' : 'Total cost'
  const unitLabel = french ? 'Coût unitaire' : 'Unit cost'
  price.setAttribute('aria-label', isTotal ? totalLabel : unitLabel)
}
function purchaseControl(detail, canUnlock, activate) {
  const dock = find(detail, '.hall-actions')
  const current = dock.querySelector('[data-hall-buy],[data-hall-build]')
  const action = canUnlock ? 'hallBuild' : 'hallBuy'
  if (current && Object.hasOwn(current.dataset, action)) return current
  current?.remove()
  const control = createUIElement('button')
  control.classList.add('primary')
  control.dataset[action] = ''
  if (canUnlock) {
    const arrow = document.createElement('span')
    arrow.setAttribute('aria-hidden', 'true')
    arrow.textContent = ' ›'
    control.prepend(
      getLanguage() === 'fr' ? 'Comment débloquer' : 'How to unlock',
      arrow,
    )
  } else control.prepend('')
  dock.prepend(control)
  bindPress(control, () => activate(canUnlock))
  return control
}
function purchaseTexts({ unit, amount, maximum, pending, turn, hasRoom }) {
  if (pending) return ['Recruiting…', 'Recrutement…']
  if (!turn) return ['Available on your turn', 'Disponible à ton tour']
  if (!unit.built) return ['Dwelling required', 'Bâtiment requis']
  if (!hasRoom) return ['Garrison full', 'Garnison pleine']
  if (!unit.count) return ['Sold out', 'Stock épuisé']
  if (!maximum) return ['Not enough resources', 'Ressources insuffisantes']
  return [`Recruit ${amount}`, `Recruter ${amount}`]
}
function showPurchase(control, offer) {
  const { amount, maximum, pending, turn, hasRoom } = offer
  const [english, french] = purchaseTexts(offer)
  const text = getLanguage() === 'fr' ? french : english
  const label = required(control.firstChild, 'purchase label')
  if (label.textContent !== text) label.textContent = text
  control.disabled = pending || !turn || !maximum || !amount || !hasRoom
  control.toggleAttribute('aria-busy', pending)
}
export function showDetail(detail, offer, actions) {
  const { unit, amount, maximum, pending, canUnlock } = offer
  if (detail.dataset['unit'] !== String(unit.id))
    buildDetail(detail, unit, actions)
  showPrice(detail, offer, actions.prices)
  detail.dataset['locked'] = String(!unit.built)
  const input = find(detail, 'input')
  input.max = String(maximum)
  if (document.activeElement !== input) input.value = String(amount)
  const control = purchaseControl(detail, canUnlock, actions.activate)
  if (!canUnlock) showPurchase(control, offer)
  for (const selector of [
    '[data-hall-less]',
    '[data-hall-more]',
    '[data-hall-max]',
    'input',
  ])
    find(detail, selector).disabled = pending || !maximum
}
