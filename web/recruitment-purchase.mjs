import { getLanguage } from './locale-state.mjs'
import { bindPress } from './mobile-press.mjs'
import { detailMarkup } from './recruitment-hall-markup.mjs'
import { recruitMaximum } from './recruitment-stock.mjs'
import { required } from './required-value.mjs'
import { startWait } from './timed-wait.mjs'
import { createUIElement, renderMarkup } from './ui/material-components.mjs'
const previewDelay = 320
const quantityControls =
  '[data-hall-less],[data-hall-more],[data-hall-max],input'
export const partOf = (root, selector) =>
  required(root.querySelector(selector), selector)
const translated = (english, french) =>
  getLanguage() === 'fr' ? french : english
const unitOf = ({ families }, unitId) =>
  families
    .flatMap(({ variants }) => variants)
    .find((unit) => unit.id === unitId)
const dwellingOf = ({ state }, unit) =>
  (state.buildings || []).find(
    (building) => building.id === unit.requiredBuildingId,
  )
function purchaseAction(detail, canUnlock, activate) {
  const dock = partOf(detail, '.hall-actions')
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
    control.prepend(translated('How to unlock', 'Comment débloquer'), arrow)
  } else control.prepend('')
  dock.prepend(control)
  bindPress(control, () => activate(canUnlock))
  return control
}
function purchaseLabel({ amount, pending, state }, unit, hasRoom, maximum) {
  if (pending) return translated('Recruiting…', 'Recrutement…')
  if (!state.turn)
    return translated('Available on your turn', 'Disponible à ton tour')
  if (!unit.built) return translated('Dwelling required', 'Bâtiment requis')
  if (!hasRoom) return translated('Garrison full', 'Garnison pleine')
  if (!unit.count) return translated('Sold out', 'Stock épuisé')
  if (!maximum)
    return translated('Not enough resources', 'Ressources insuffisantes')
  return `${translated('Recruit', 'Recruter')} ${amount}`
}
function markSelected(panel, selectedId) {
  for (const form of panel.querySelectorAll('[data-family-select]')) {
    const active = String(Number(form.dataset['familySelect']) === selectedId)
    if (form.getAttribute('aria-pressed') !== active)
      form.setAttribute('aria-pressed', active)
    const canvas = partOf(form, 'canvas')
    if (canvas.dataset['hallActive'] !== active)
      canvas.dataset['hallActive'] = active
  }
}
function createPreviewTimer(command) {
  let cancel
  const stop = () => {
    cancel?.()
    cancel = undefined
  }
  return {
    stop,
    start(unit) {
      stop()
      const wait = startWait(previewDelay)
      cancel = wait.cancel
      void wait.finished.then(() => command(60, unit.level, unit.id))
    },
  }
}
function createPriceLine({ prices }) {
  const drawn = new WeakMap()
  return (detail, { amount, state }, unit) => {
    const price = partOf(detail, '.hall-unit-price')
    const total = !!unit.built && amount > 0
    const title = total ? 'Total' : translated('Cost', 'Coût')
    const markup = `<span>${title}</span>${prices(unit, total ? amount : 1, state.resourceTypes)}`
    if (drawn.get(price) !== markup) {
      drawn.set(price, markup)
      renderMarkup(price, markup)
    }
    price.setAttribute(
      'aria-label',
      total
        ? translated('Total cost', 'Coût total')
        : translated('Unit cost', 'Coût unitaire'),
    )
  }
}
function bindQuantity(detail, session, change) {
  const most = () =>
    recruitMaximum(unitOf(session, session.selectedId), session.state.resources)
  const press = (selector, next) =>
    bindPress(partOf(detail, selector), () => change(next()))
  press('[data-hall-less]', () => Math.max(0, session.amount - 1))
  press('[data-hall-more]', () => Math.min(most(), session.amount + 1))
  press('[data-hall-max]', most)
  const input = partOf(detail, 'input')
  input.addEventListener('input', () =>
    change(Math.max(0, Math.min(most(), Math.floor(Number(input.value) || 0)))),
  )
}
function armyAccepts({ armies }, unit) {
  const slots = armies?.[0]?.slots
  return !slots?.length || slots.some((slot) => !slot || slot.id === unit.id)
}
export function createPurchase(options, session) {
  const { command, openBuildings, panel, stats } = options
  const preview = createPreviewTimer(command)
  const drawPrice = createPriceLine(options)
  const selected = () =>
    required(unitOf(session, session.selectedId), 'selected creature')
  function activate(canUnlock) {
    const unit = selected()
    const { count, id: unitId, level, name } = unit
    if (canUnlock) {
      const dwelling = required(dwellingOf(session, unit), 'dwelling')
      const open = required(openBuildings, 'building screen')
      open(dwelling.id, name, unitId)
      return
    }
    preview.stop()
    command(60, level, unitId)
    const armies = JSON.stringify(session.state.armies)
    session.pending = { id: unitId, count, armies, started: Date.now() }
    render()
    command(61, level, unitId, session.amount)
  }
  function openDetail(detail, unit) {
    if (detail.dataset['unit'] === String(unit.id)) return
    detail.dataset['unit'] = String(unit.id)
    renderMarkup(detail, detailMarkup(unit, stats(unit)))
    const context = createUIElement('div')
    context.classList.add('hall-purchase-context')
    context.append(
      partOf(detail, '.hall-feature'),
      partOf(detail, '.hall-quantity'),
    )
    detail.prepend(context)
    bindQuantity(detail, session, (amount) => {
      session.amount = amount
      render()
    })
  }
  function render() {
    const { pending, selectedId, state } = session
    markSelected(panel, selectedId)
    const unit = selected()
    const hasRoom = armyAccepts(state, unit)
    const detail = partOf(panel, '.hall-detail')
    const maximum = recruitMaximum(unit, state.resources)
    session.amount = Math.min(maximum, Math.max(1, session.amount))
    openDetail(detail, unit)
    const canUnlock =
      !unit.built && !!dwellingOf(session, unit) && !!openBuildings
    drawPrice(detail, session, unit)
    detail.dataset['locked'] = String(!unit.built)
    const input = partOf(detail, 'input')
    input.max = String(maximum)
    if (document.activeElement !== input) input.value = String(session.amount)
    const buy = purchaseAction(detail, canUnlock, activate)
    if (!canUnlock) {
      const label = required(buy.firstChild, 'purchase label')
      const text = purchaseLabel(session, unit, hasRoom, maximum)
      if (label.textContent !== text) label.textContent = text
      buy.disabled =
        !!pending || !state.turn || !maximum || !session.amount || !hasRoom
      buy.toggleAttribute('aria-busy', !!pending)
    }
    for (const control of detail.querySelectorAll(quantityControls))
      control.disabled = !!pending || !maximum
  }
  return {
    render,
    stopPreview: preview.stop,
    select(unitId) {
      if (session.selectedId === unitId) return
      session.selectedId = unitId
      session.amount = 1
      preview.start(selected())
      render()
    },
  }
}
