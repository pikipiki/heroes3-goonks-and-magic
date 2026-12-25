import { creaturePortrait } from './creature-portraits.mjs'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import {
  constructionReason,
  descriptionOf,
  displayName,
  findBuilding,
  isGrail,
  isLocked,
  localName,
  nextBuildingPrerequisite,
  prerequisites,
  projectFor,
  turnReason,
} from './town-building-model.mjs'
import type {
  BuildingCard,
  ConstructionBuilding,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'
import { escapeUI, uiText } from './ui/primitives.mjs'

const baseGrowth: Readonly<Record<string, number>> = {
  citadel: 50,
  castle: 100,
}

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

function effectsMarkup(building: BuildingCard) {
  const variants = building.variants || [building]
  const texts = [...new Set(variants.map(descriptionOf).filter(Boolean))].map(
    (text) => escapeUI(text),
  )
  if (texts.length > 1)
    return `<h4>Effets selon la variante</h4><ul>${texts.map((text) => `<li>${text}</li>`).join('')}</ul>`

  return texts.map((text) => `<p>${text}</p>`).join('')
}

function reasonFor(
  { turn }: ConstructionState,
  building: ConstructionBuilding,
  waiting: string,
) {
  if (building.built) return ''

  if (!building.allowed) return constructionReason(building)

  return turn ? '' : waiting
}

function blockerMarkup(
  { project }: ConstructionView,
  state: ConstructionState,
  building: ConstructionBuilding,
) {
  const prerequisite = nextBuildingPrerequisite(state, building)
  if (prerequisite)
    return `<div class="building-prerequisite"><strong>Construis d’abord</strong>
      <span>${escapeUI(displayName(prerequisite))}</span></div>
      `

  const reason = reasonFor(state, building, 'Disponible à ton tour')
  if (!reason) return ''

  const text =
    project && building.state === 5
      ? 'La ville a déjà construit aujourd’hui. Tu pourras reprendre demain.'
      : reason

  return `<p class="building-reason">${escapeUI(text)}</p>`
}

function benefitMarkup({ unlocksCreature: unit, key }: ConstructionBuilding) {
  if (unit)
    return `<div class="building-benefit-creature">${creaturePortrait(unit)}<div>
          <strong>${escapeUI(unit.name)}</strong><p>🔒 Actuellement verrouillée</p></div></div>`

  const growth = baseGrowth[localName(key)]

  return growth
    ? `<strong><span>Croissance de base des créatures</span> +${growth} %</strong>`
    : ''
}

export function detailMarkup(
  artwork: BuildingArtwork,
  view: ConstructionView,
  state: ConstructionState,
  building: BuildingCard,
): string {
  const effects = effectsMarkup(building)
  const benefit = benefitMarkup(building)
  const gains =
    !building.built && (benefit || effects)
      ? `<section class="building-benefit">
          <h4>${building.unlocksCreature ? 'Se débloque après construction' : 'Après construction'}</h4>
          ${benefit}${effects}</section>`
      : effects

  return `<article class="building-detail">${artwork.picture(state, building)}
        <div><h3 tabindex="-1">${escapeUI(displayName(building))}</h3>
        ${gains}
        ${blockerMarkup(view, state, building)}
</div></article>`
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
    reasonFor(state, building, turnReason()) || view.construction !== undefined
  const price = building.built
    ? ''
    : `<div class="building-dock-cost" aria-label="${costLabel()}">${artwork.cost(state, building)}</div>`

  return `${price}<button type="button" class="primary" data-building-action ${blocked ? 'disabled' : ''}>${commandLabel(view, building)}</button>${back}`
}
