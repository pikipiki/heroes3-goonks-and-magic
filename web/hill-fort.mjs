import {
  actionDockMarkup,
  escapeUI,
  renderMarkup,
  resourceCostMarkup,
  screenHeaderMarkup,
  uiText,
} from './ui/material-components.mjs'
import { useModalBoundary } from './ui/modal-boundary.mjs'

const closeAction = 2
const upgradeAction = 1
const modal = {
  name: 'hill-fort',
  modal: true,
  close: '[data-hill-fort-close]',
}

function selectedCost(units, selected) {
  const total = []
  for (const unit of units) {
    if (!selected.has(unit.slot)) continue
    unit.cost.forEach((value, index) => {
      total[index] = (total[index] || 0) + value
    })
  }
  return total
}

function rosterMarkup(units, selected, locked, price) {
  return units
    .map((unit) => {
      const checked = selected.has(unit.slot)
      const details = unit.available
        ? unit.targetName
        : unit.limited
          ? uiText('Unavailable at this fort', 'Indisponible dans ce fort')
          : uiText('Fully upgraded', 'Évolution maximale')
      return `<label data-hill-fort-row="${unit.slot}:${checked}:${locked}:${unit.available}" class="hill-fort__troop${checked ? ' hill-fort__troop--checked' : ''}">
      <input type="checkbox" data-hill-fort-slot="${unit.slot}" aria-label="${escapeUI(unit.name)}" ${checked ? 'checked' : ''} ${locked || !unit.available ? 'disabled' : ''}>
      <span class="hill-fort__card">
        <canvas width="58" height="64" data-hill-fort-art="${unit.slot}" aria-hidden="true"></canvas>
        <span class="hill-fort__identity"><strong>${escapeUI(unit.name)} × ${unit.count}</strong><span>${escapeUI(details)}</span></span>
        ${unit.available ? `<span class="hill-fort__price">${price(unit.cost)}</span>` : ''}
      </span>
    </label>`
    })
    .join('')
}

function operationStatus(operation) {
  if (operation.status === 'changed') {
    return uiText(
      'The quote changed. Review the current selection.',
      'Le devis a changé. Vérifie la sélection.',
    )
  }
  const upgraded = operation.completedSteps || 0
  return operation.status === 'done'
    ? uiText(`Stacks upgraded: ${upgraded}`, `Troupes améliorées · ${upgraded}`)
    : uiText(
        `Upgrade interrupted. Stacks upgraded: ${upgraded}`,
        `Amélioration interrompue. Troupes améliorées · ${upgraded}`,
      )
}

function quote(model) {
  const { state, selected } = model
  const units = state.hillFort.units
  const available = units.filter((unit) => unit.available)
  const total = selectedCost(units, selected)
  const affordable = total.every(
    (value, index) => value >= 0 && value <= (state.resources?.[index] || 0),
  )
  return { units, available, total, affordable }
}

function render(model) {
  const { panel, state, pending, selected, confirming, receipt } = model
  const { units, available, total, affordable } = quote(model)
  const locked = !state.turn || pending !== null
  const count = selected.size
  const all = available.length > 0 && available.length === count
  const price = (values) =>
    resourceCostMarkup({ values, resourceTypes: state.resourceTypes }) ||
    uiText('Free', 'Gratuit')
  const heading = confirming
    ? uiText('Confirm upgrades', 'Confirmer les améliorations')
    : uiText(`Stacks selected: ${count}`, `Troupes sélectionnées · ${count}`)
  const status =
    pending !== null
      ? uiText('Upgrading…', 'Amélioration en cours…')
      : count && !affordable
        ? uiText('Not enough resources', 'Ressources insuffisantes')
        : receipt
  const secondary = confirming
    ? uiText('Cancel', 'Annuler')
    : all
      ? uiText('Uncheck all', 'Tout décocher')
      : uiText('Check all', 'Tout cocher')
  const primary = confirming
    ? uiText('Confirm', 'Confirmer')
    : uiText('Upgrade', 'Améliorer')
  const scrollTop = panel.querySelector('.hill-fort__roster')?.scrollTop || 0
  const focused = document.activeElement?.dataset.hillFortSlot
  renderMarkup(
    panel,
    `
    ${screenHeaderMarkup({
      title: state.hillFort.title,
      titleId: 'hill-fort-title',
      closeAttributes: `data-hill-fort-close ${pending !== null ? 'disabled' : ''}`,
    })}
    <section class="hill-fort__roster" aria-label="${uiText('Army', 'Armée')}">
      <p>${
        available.length
          ? uiText(
              'Check the stacks you want to upgrade.',
              'Coche les troupes à améliorer.',
            )
          : uiText(
              'No upgrades are available here.',
              'Aucune amélioration disponible ici.',
            )
      }</p>
      ${rosterMarkup(units, selected, locked || confirming, price)}
    </section>
    <aside class="hill-fort__summary">
      <div class="hill-fort__quote" aria-live="polite">
        <div class="hill-fort__total"><span>${heading}</span><span>${count ? price(total) : '—'}</span></div>
        ${status ? `<p>${escapeUI(status)}</p>` : ''}
      </div>
      ${actionDockMarkup(`
        <button type="button" data-hill-fort-secondary ${locked || !available.length ? 'disabled' : ''}>${secondary}</button>
        <button type="button" class="primary" data-hill-fort-upgrade ${locked || !count || !affordable ? 'disabled' : ''}>${primary}</button>
      `)}
    </aside>`,
    { stable: true },
  )
  panel.querySelector('.hill-fort__roster').scrollTop = scrollTop
  if (focused !== undefined)
    panel
      .querySelector(`[data-hill-fort-slot="${focused}"]`)
      ?.focus({ preventScroll: true })
}

function bindControls(model, command) {
  const { panel, selected } = model
  panel.addEventListener(
    'change',
    (event) => {
      const checkbox = event.target
      if (
        event.isTrusted ||
        !checkbox.matches('[data-hill-fort-slot]') ||
        checkbox.disabled
      )
        return
      const slot = Number(checkbox.dataset.hillFortSlot)
      if (checkbox.checked) selected.add(slot)
      else selected.delete(slot)
      model.receipt = ''
      queueMicrotask(() => {
        if (panel.isConnected) render(model)
      })
    },
    { capture: true },
  )

  panel.addEventListener('click', (event) => {
    const button = event.target.closest('button:not(:disabled)')
    if (!button || model.pending !== null) return
    if (button.hasAttribute('data-hill-fort-close')) {
      command(closeAction, 0, 0, model.state.windowToken)
      return
    }
    const { available, affordable } = quote(model)
    model.receipt = ''
    if (button.hasAttribute('data-hill-fort-secondary')) {
      if (model.confirming) model.confirming = false
      else if (selected.size === available.length) selected.clear()
      else for (const unit of available) selected.add(unit.slot)
    } else if (
      button.hasAttribute('data-hill-fort-upgrade') &&
      affordable &&
      selected.size
    ) {
      if (!model.confirming) model.confirming = true
      else {
        const mask = [...selected].reduce((bits, slot) => bits | (1 << slot), 0)
        model.pending = model.state.hillFort.hash
        command(upgradeAction, mask, model.pending, model.state.windowToken)
      }
    }
    render(model)
  })
}

function update(model, root, next) {
  const { panel, selected } = model
  if (!next.hillFort) {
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
    selected.clear()
    return
  }
  const operation = next.hillFortOperation
  if (
    model.pending !== null &&
    operation?.hash === model.pending &&
    operation.armyId === next.hillFort.armyId &&
    operation.status !== 'running'
  ) {
    model.receipt = operationStatus(operation)
    model.pending = null
    model.confirming = false
    selected.clear()
  } else if (
    model.pending === null &&
    model.state?.hillFort.hash !== next.hillFort.hash
  ) {
    model.confirming = false
    selected.clear()
  }
  model.state = next
  const key = JSON.stringify([
    next.hillFort,
    next.turn,
    next.resources,
    model.pending,
    model.receipt,
  ])
  if (model.signature === key) return
  model.signature = key
  root.dataset.hillFort = 'true'
  render(model)
  if (!panel.isConnected) {
    root.querySelector('.mobile-play').append(panel)
    useModalBoundary(panel, modal)
  }
}

function paint(model, source) {
  const { panel, state } = model
  if (!panel.isConnected) return false
  const scaleX = source.width / 800
  const scaleY = source.height / 600
  for (const unit of state.hillFort.units) {
    const canvas = panel.querySelector(`[data-hill-fort-art="${unit.slot}"]`)
    if (!unit.rect?.w || !unit.rect.h) continue
    const { x: left, y: top, w: width, h: height } = unit.rect
    canvas
      ?.getContext('2d')
      ?.drawImage(
        source,
        left * scaleX,
        top * scaleY,
        width * scaleX,
        height * scaleY,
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
  bindControls(model, command)
  return {
    update: (next) => update(model, root, next),
    paint: (source) => paint(model, source),
  }
}
