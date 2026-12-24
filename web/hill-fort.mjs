import { closestTarget } from './closest-target.mjs'
import {
  hillFortMarkup,
  operationStatus,
  quoteSelection,
} from './hill-fort-markup.mjs'
import { required } from './required-value.mjs'
import { renderMarkup } from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'
const closeAction = 2
const upgradeAction = 1
const modal = {
  name: 'hill-fort',
  modal: true,
  close: '[data-hill-fort-close]',
}
const isRecord = (value) => typeof value === 'object' && value !== null
const isFortUnit = (value) =>
  isRecord(value) && typeof value.slot === 'number' && Array.isArray(value.cost)
const isFortQuote = (value) =>
  isRecord(value) &&
  typeof value.hash === 'number' &&
  Array.isArray(value.units) &&
  value.units.every(isFortUnit)
function quoteOf(value) {
  if (!isFortQuote(value)) throw new TypeError('Invalid hill fort quote')
  return value
}
const isOpen = (model) => model.state !== undefined
function render(model) {
  const { panel } = model
  const scrollTop = panel.querySelector('.hill-fort__roster')?.scrollTop || 0
  const focused = document.activeElement?.getAttribute('data-hill-fort-slot')
  renderMarkup(panel, hillFortMarkup(model), { stable: true })
  required(
    panel.querySelector('.hill-fort__roster'),
    'hill fort roster',
  ).scrollTop = scrollTop
  if (focused)
    panel
      .querySelector(`[data-hill-fort-slot="${focused}"]`)
      ?.focus({ preventScroll: true })
}
function toggleTroop(model, event) {
  const { panel, selected } = model
  const checkbox = event.target
  if (
    event.isTrusted ||
    !(checkbox instanceof HTMLInputElement) ||
    !checkbox.matches('[data-hill-fort-slot]') ||
    checkbox.disabled
  )
    return
  const slot = Number(checkbox.dataset.hillFortSlot)
  if (checkbox.checked) selected.add(slot)
  else selected.delete(slot)
  model.receipt = ''
  queueMicrotask(() => {
    if (panel.isConnected && isOpen(model)) render(model)
  })
}
function toggleAll({ selected }, available) {
  if (selected.size === available.length) selected.clear()
  else for (const unit of available) selected.add(unit.slot)
}
function upgrade(model, command) {
  if (!model.confirming) {
    model.confirming = true
    return
  }
  const { hillFort, windowToken } = model.state
  const mask = [...model.selected].reduce((bits, slot) => bits | (1 << slot), 0)
  model.pending = hillFort.hash
  command(upgradeAction, mask, hillFort.hash, windowToken)
}
function press(model, command, event) {
  const button = closestTarget(event, 'button:not(:disabled)')
  if (!button || model.pending !== null) return
  if (button.hasAttribute('data-hill-fort-close')) {
    command(closeAction, 0, 0, model.state.windowToken)
    return
  }
  const { available, affordable } = quoteSelection(model)
  model.receipt = ''
  if (button.hasAttribute('data-hill-fort-secondary')) {
    if (model.confirming) model.confirming = false
    else toggleAll(model, available)
  } else if (
    button.hasAttribute('data-hill-fort-upgrade') &&
    affordable &&
    model.selected.size
  )
    upgrade(model, command)
  render(model)
}
function close(model, root) {
  const { panel } = model
  if (panel.isConnected) {
    panel.remove()
    useModalBoundary(panel, modal)
  }
  delete root.dataset.hillFort
  model.state = undefined
  model.signature = undefined
  model.confirming = false
  model.pending = null
  model.receipt = ''
  model.selected.clear()
}
function acceptAnswer(model, hillFort, operation) {
  const { pending, selected } = model
  if (pending === null) {
    if (model.state?.hillFort.hash === hillFort.hash) return
  } else {
    if (
      operation.hash !== pending ||
      operation.armyId !== hillFort.armyId ||
      operation.status === 'running'
    )
      return
    model.receipt = operationStatus(operation)
    model.pending = null
  }
  model.confirming = false
  selected.clear()
}
function update(model, root, next) {
  const { panel } = model
  if (!next.hillFort) {
    close(model, root)
    return
  }
  const hillFort = quoteOf(next.hillFort)
  const operation = next.hillFortOperation
  acceptAnswer(model, hillFort, isRecord(operation) ? operation : {})
  const state = {
    ...next,
    hillFort,
    windowToken: required(next.windowToken, 'hill fort window'),
  }
  model.state = state
  const key = JSON.stringify([
    hillFort,
    next.turn,
    next.resources,
    model.pending,
    model.receipt,
  ])
  if (model.signature === key) return
  model.signature = key
  root.dataset.hillFort = 'true'
  render(Object.assign(model, { state }))
  if (!panel.isConnected) {
    required(root.querySelector('.mobile-play'), 'game area').append(panel)
    useModalBoundary(panel, modal)
  }
}
function paint({ panel, state }, source) {
  if (!panel.isConnected || !state) return false
  const scaleX = source.width / 800
  const scaleY = source.height / 600
  for (const { slot, rect } of state.hillFort.units) {
    if (!rect?.w || !rect.h) continue
    panel
      .querySelector(`[data-hill-fort-art="${slot}"]`)
      ?.getContext('2d')
      ?.drawImage(
        source,
        rect.x * scaleX,
        rect.y * scaleY,
        rect.w * scaleX,
        rect.h * scaleY,
        0,
        0,
        58,
        64,
      )
  }
  return true
}
export function createHillFort({ root, command }) {
  const panel = document.createElement('section')
  panel.className = 'hill-fort'
  panel.setAttribute('aria-labelledby', 'hill-fort-title')
  const model = {
    panel,
    state: undefined,
    signature: undefined,
    confirming: false,
    pending: null,
    receipt: '',
    selected: new Set(),
  }
  panel.addEventListener('change', (event) => toggleTroop(model, event), {
    capture: true,
  })
  panel.addEventListener('click', (event) => {
    if (isOpen(model)) press(model, command, event)
  })
  return {
    update: (next) => update(model, root, next),
    paint: (source) => paint(model, source),
  }
}
