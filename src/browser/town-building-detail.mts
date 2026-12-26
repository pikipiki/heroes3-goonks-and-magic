import { buildingBlockReason } from './town-building-detail-content.mjs'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import {
  displayName,
  findBuilding,
  isGrail,
  isLocked,
  nextBuildingPrerequisite,
  prerequisites,
  projectFor,
} from './town-building-model.mjs'
import type {
  ConstructionBuilding,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'
import { escapeUI, uiText } from './ui/primitives.mjs'

const costLabel = () => uiText('Construction cost', 'Coût de construction')

export function projectMarkup(
  { project, projectExpanded }: ConstructionView,
  state: ConstructionState,
  building: ConstructionBuilding,
  wide: boolean,
): string {
  const current =
    project ||
    (prerequisites(state, building).length ? projectFor(state, building) : null)
  const goal = current && findBuilding(state, current.id)
  if (!goal) return ''

  const steps = current.steps.flatMap((step) => {
    const item = findBuilding(state, step)
    if (!item) return []

    const shown = item.id === building.id ? 'aria-current="step"' : ''

    return `<li ${shown} ${item.built ? 'data-built' : ''}><button type="button" data-building-project-step="${item.id}" ${shown}>${escapeUI(displayName(item))}</button></li>`
  })

  return `<details ${(projectExpanded ?? wide) ? 'open' : ''} class="building-project" aria-label="${uiText('Construction dependencies', 'Dépendances de construction')}">
      <summary><span class="building-project-head"><small>${uiText('Goal', 'Objectif')}</small><span>${escapeUI(displayName(goal))}</span></span></summary>
      <ol data-ui-stepper aria-label="${uiText('Construction steps', 'Étapes de construction')}">${steps.join('')}</ol>
    </details>`
}

function improvementMarkup(
  artwork: BuildingArtwork,
  state: ConstructionState,
  { improvement }: ConstructionBuilding,
) {
  if (!improvement) return ''

  const { growth, current, amount, availableToday, affordable } = improvement
  const label = growth
    ? uiText('Weekly growth', 'Croissance hebdomadaire')
    : uiText('Gold per day', 'Or par jour')
  const ready = state.turn && availableToday && affordable

  return `<section class="building-price"><h4>${label}</h4><p>+${current} → +${current + amount}</p>${artwork.cost(state, improvement)}<button type="button" class="primary" data-building-improve ${ready ? '' : 'disabled'}>${uiText('Improve', 'Améliorer')}</button></section>`
}

function availability(
  { turn }: ConstructionState,
  building: ConstructionBuilding,
) {
  if (building.built) return uiText('Already built', 'Déjà construit')

  if (building.allowed && turn)
    return uiText('Ready to build', 'Prêt à construire')

  return isLocked(building)
    ? uiText('To unlock', 'À débloquer')
    : uiText('Unavailable', 'Indisponible')
}

export function sideMarkup(
  artwork: BuildingArtwork,
  state: ConstructionState,
  building: ConstructionBuilding,
  completed: string,
): string {
  const dockCost = !building.built && !nextBuildingPrerequisite(state, building)
  const price = building.built
    ? improvementMarkup(artwork, state, building)
    : `<div class="building-price" aria-label="${costLabel()}"><small>${costLabel()}</small>${artwork.cost(state, building)}</div>`

  return `<article class="building-side-info" data-dock-cost="${dockCost}"><p class="building-availability">${escapeUI(availability(state, building))}</p>${price}${completed}</article>`
}

function commandLabel(
  { construction }: ConstructionView,
  building: ConstructionBuilding,
) {
  if (construction === building.id)
    return uiText('Building…', 'Construction en cours…')

  if (building.built) return uiText('View', 'Voir')

  return isGrail(building)
    ? uiText('Install Grail', 'Installer le Graal')
    : uiText('Build', 'Construire')
}

export function actionsMarkup(
  artwork: BuildingArtwork,
  view: ConstructionView,
  state: ConstructionState,
  building: ConstructionBuilding,
): string {
  const back = `<button type="button" data-building-back>${uiText('Back', 'Retour')}</button>`
  if (view.unlockRoute && building.built) return back

  const prerequisite = nextBuildingPrerequisite(state, building)
  if (prerequisite)
    return `<button type="button" class="primary" data-building-prerequisite="${prerequisite.id}"><span>${uiText('Go to', 'Aller à')} ${escapeUI(displayName(prerequisite))} ›</span></button>${back}`

  const blocked =
    buildingBlockReason(state, building) || view.construction !== undefined
  const price = building.built
    ? ''
    : `<div class="building-dock-cost" aria-label="${costLabel()}">${artwork.cost(state, building)}</div>`

  return `${price}<button type="button" class="primary" data-building-action ${blocked ? 'disabled' : ''}>${commandLabel(view, building)}</button>${back}`
}
