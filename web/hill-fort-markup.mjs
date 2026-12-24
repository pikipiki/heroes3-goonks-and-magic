import {
  actionDockMarkup,
  escapeUI,
  resourceCostMarkup,
  screenHeaderMarkup,
  uiText,
} from './ui/material-components.mjs'
function selectedCost(units, selected) {
  const total = []
  for (const unit of units) {
    if (!selected.has(unit.slot)) continue
    for (const [index, value] of unit.cost.entries())
      total[index] = (total[index] || 0) + value
  }
  return total
}
export function quoteSelection({ state, selected }) {
  const { units } = state.hillFort
  const available = units.filter((unit) => unit.available)
  const total = selectedCost(units, selected)
  const affordable = total.every(
    (value, index) => value >= 0 && value <= (state.resources?.[index] || 0),
  )
  return { units, available, total, affordable }
}
function unitMarkup(unit, checked, locked, price) {
  const refusal = unit.limited
    ? uiText('Unavailable at this fort', 'Indisponible dans ce fort')
    : uiText('Fully upgraded', 'Évolution maximale')
  const details = unit.available ? unit.targetName : refusal
  return `<label data-hill-fort-row="${unit.slot}:${checked}:${locked}:${unit.available}" class="hill-fort__troop${checked ? ' hill-fort__troop--checked' : ''}">
      <input type="checkbox" data-hill-fort-slot="${unit.slot}" aria-label="${escapeUI(unit.name)}" ${checked ? 'checked' : ''} ${locked || !unit.available ? 'disabled' : ''}>
      <span class="hill-fort__card">
        <canvas width="58" height="64" data-hill-fort-art="${unit.slot}" aria-hidden="true"></canvas>
        <span class="hill-fort__identity"><strong>${escapeUI(unit.name)} × ${unit.count}</strong><span>${escapeUI(details)}</span></span>
        ${unit.available ? `<span class="hill-fort__price">${price(unit.cost)}</span>` : ''}
      </span>
    </label>`
}
export function operationStatus(operation) {
  if (operation.status === 'changed') {
    return uiText(
      'The quote changed. Review the current selection.',
      'Le devis a changé. Vérifie la sélection.',
    )
  }
  const upgraded = Number(operation.completedSteps) || 0
  return operation.status === 'done'
    ? uiText(`Stacks upgraded: ${upgraded}`, `Troupes améliorées · ${upgraded}`)
    : uiText(
        `Upgrade interrupted. Stacks upgraded: ${upgraded}`,
        `Amélioration interrompue. Troupes améliorées · ${upgraded}`,
      )
}
function statusText({ selected, pending, receipt }, affordable) {
  if (pending !== null) return uiText('Upgrading…', 'Amélioration en cours…')
  return selected.size && !affordable
    ? uiText('Not enough resources', 'Ressources insuffisantes')
    : receipt
}
function actionsMarkup(
  { state, selected, confirming, pending },
  available,
  affordable,
) {
  const locked = !state.turn || pending !== null
  const count = selected.size
  const all = available > 0 && available === count
  const toggleAll = all
    ? uiText('Uncheck all', 'Tout décocher')
    : uiText('Check all', 'Tout cocher')
  const secondary = confirming ? uiText('Cancel', 'Annuler') : toggleAll
  const primary = confirming
    ? uiText('Confirm', 'Confirmer')
    : uiText('Upgrade', 'Améliorer')
  return actionDockMarkup(`
        <button type="button" data-hill-fort-secondary ${locked || !available ? 'disabled' : ''}>${secondary}</button>
        <button type="button" class="primary" data-hill-fort-upgrade ${locked || !count || !affordable ? 'disabled' : ''}>${primary}</button>
      `)
}
function summaryMarkup(selection, total, affordable, price) {
  const count = selection.selected.size
  const heading = selection.confirming
    ? uiText('Confirm upgrades', 'Confirmer les améliorations')
    : uiText(`Stacks selected: ${count}`, `Troupes sélectionnées · ${count}`)
  const status = statusText(selection, affordable)
  return `<div class="hill-fort__quote" aria-live="polite">
        <div class="hill-fort__total"><span>${heading}</span><span>${count ? price(total) : '—'}</span></div>
        ${status ? `<p>${escapeUI(status)}</p>` : ''}
      </div>`
}
export function hillFortMarkup(selection) {
  const { state, selected, confirming, pending } = selection
  const { units, available, total, affordable } = quoteSelection(selection)
  const locked = !state.turn || pending !== null || confirming
  const price = (values) =>
    resourceCostMarkup({ values, resourceTypes: state.resourceTypes }) ||
    uiText('Free', 'Gratuit')
  const rows = units.map((unit) =>
    unitMarkup(unit, selected.has(unit.slot), locked, price),
  )
  const help = available.length
    ? uiText(
        'Check the stacks you want to upgrade.',
        'Coche les troupes à améliorer.',
      )
    : uiText(
        'No upgrades are available here.',
        'Aucune amélioration disponible ici.',
      )
  return `
    ${screenHeaderMarkup({
      title: state.hillFort.title,
      titleId: 'hill-fort-title',
      closeAttributes: `data-hill-fort-close ${pending !== null ? 'disabled' : ''}`,
    })}
    <section class="hill-fort__roster" aria-label="${uiText('Army', 'Armée')}">
      <p>${help}</p>
      ${rows.join('')}
    </section>
    <aside class="hill-fort__summary">
      ${summaryMarkup(selection, total, affordable, price)}
      ${actionsMarkup(selection, available.length, affordable)}
    </aside>`
}
