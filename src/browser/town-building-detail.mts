import { getLanguage } from './locale-state.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
import {
  displayName,
  findBuilding,
  isLocked,
  nextBuildingPrerequisite,
  prerequisites,
  projectFor,
} from './town-building-model.mjs'
import { escapeUI, uiText } from './ui/primitives.mjs'

import type { TownBuildingProjectProps } from '../components/town/TownBuildingProject/TownBuildingProject.types.js'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import type {
  ConstructionBuilding,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'

const costLabel = () => uiText('Construction cost', 'Coût de construction')

export function buildingProject(
  view: ConstructionView,
  state: ConstructionState,
  building: ConstructionBuilding,
  wide: boolean,
): TownBuildingProjectProps | null {
  const current =
    view.project ??
    (prerequisites(state, building).length ? projectFor(state, building) : null)
  const goal = current && findBuilding(state, current.id)
  if (!goal) {
    return null
  }

  const language = getLanguage()
  const expanded = view.projectExpanded ?? wide
  const label = readMessage('buildingProject.dependencies', language)
  const goalLabel = readMessage('buildingProject.goal', language)
  const goalName = displayName(goal)
  const stepsLabel = readMessage('buildingProject.steps', language)
  const steps = current.steps.flatMap((stepId) => {
    const step = findBuilding(state, stepId)
    if (!step) {
      return []
    }

    const label = displayName(step)
    const completed = Boolean(step.built)

    return [{ id: step.id, label, completed }]
  })
  const stepper = { label: stepsLabel, activeId: building.id, steps }

  function onExpanded(nextExpanded: boolean): void {
    view.projectExpanded = nextExpanded
  }

  return { expanded, label, goalLabel, goalName, steps: stepper, onExpanded }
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
): string {
  const dockCost = !building.built && !nextBuildingPrerequisite(state, building)
  const price = building.built
    ? improvementMarkup(artwork, state, building)
    : `<div class="building-price" aria-label="${costLabel()}"><small>${costLabel()}</small>${artwork.cost(state, building)}</div>`

  return `<article class="building-side-info" data-dock-cost="${dockCost}"><p class="building-availability">${escapeUI(availability(state, building))}</p>${price}</article>`
}
