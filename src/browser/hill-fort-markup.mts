import {
  actionDockMarkup,
  escapeUI,
  resourceCostMarkup,
  screenHeaderMarkup,
  uiText,
} from './ui/material-components.mjs'

export interface FortRect {
  readonly x: number
  readonly y: number
  readonly w: number
  readonly h: number
}

export interface FortUnit {
  readonly slot: number
  readonly cost: readonly number[]
  readonly name?: string
  readonly count?: number
  readonly available?: boolean
  readonly limited?: boolean
  readonly targetName?: string
  readonly rect?: FortRect
}

export interface FortQuote {
  readonly hash: number
  readonly armyId?: unknown
  readonly title?: string
  readonly units: readonly FortUnit[]
}

export interface FortOperation {
  readonly hash?: unknown
  readonly armyId?: unknown
  readonly status?: unknown
  readonly completedSteps?: unknown
}

export interface FortState {
  readonly turn?: boolean
  readonly resources?: readonly number[]
  readonly resourceTypes?: unknown
  readonly windowToken: number
  readonly hillFort: FortQuote
}

export interface FortSelection {
  readonly state: FortState
  readonly selected: ReadonlySet<number>
  readonly confirming: boolean
  readonly pending: number | null
  readonly receipt: string
}

function selectedCost(
  units: readonly FortUnit[],
  selected: ReadonlySet<number>,
) {
  const total: number[] = []
  for (const unit of units) {
    if (!selected.has(unit.slot)) continue

    for (const [index, value] of unit.cost.entries())
      total[index] = (total[index] || 0) + value
  }

  return total
}

export function quoteSelection({
  state,
  selected,
}: Pick<FortSelection, 'state' | 'selected'>) {
  const { units } = state.hillFort
  const available = units.filter((unit) => unit.available)
  const total = selectedCost(units, selected)
  const affordable = total.every(
    (value, index) => value >= 0 && value <= (state.resources?.[index] || 0),
  )

  return { units, available, total, affordable }
}

function unitMarkup(
  unit: FortUnit,
  checked: boolean,
  locked: boolean,
  price: (values: readonly number[]) => string,
) {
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

export function operationStatus(operation: FortOperation) {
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

function statusText(
  { selected, pending, receipt }: FortSelection,
  affordable: boolean,
) {
  if (pending !== null) return uiText('Upgrading…', 'Amélioration en cours…')

  return selected.size && !affordable
    ? uiText('Not enough resources', 'Ressources insuffisantes')
    : receipt
}

function actionsMarkup(
  { state, selected, confirming, pending }: FortSelection,
  available: number,
  affordable: boolean,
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

function summaryMarkup(
  selection: FortSelection,
  total: readonly number[],
  affordable: boolean,
  price: (values: readonly number[]) => string,
) {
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

export function hillFortMarkup(selection: FortSelection) {
  const { state, selected, confirming, pending } = selection
  const { units, available, total, affordable } = quoteSelection(selection)
  const locked = !state.turn || pending !== null || confirming

  const price = (values: readonly number[]) =>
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
