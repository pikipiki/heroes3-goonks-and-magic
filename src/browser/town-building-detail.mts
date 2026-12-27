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

import type { Language } from './locale-state.mjs'
import type { TownBuildingSideInfo } from '../pages/TownBuildingPresentation/TownBuildingPresentation.types.js'
import type { TownBuildingPriceProps } from '../components/town/TownBuildingPrice/TownBuildingPrice.types.js'
import type { TownBuildingProjectProps } from '../components/town/TownBuildingProject/TownBuildingProject.types.js'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import type {
  ConstructionBuilding,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'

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

function buildingPrice(
  artwork: BuildingArtwork,
  state: ConstructionState,
  building: ConstructionBuilding,
  language: Language,
): TownBuildingPriceProps | null {
  if (!building.built) {
    const label = readMessage('buildingDock.cost', language)
    const rows = artwork.costRows(state, building)

    return { kind: 'construction', label, rows }
  }

  const { improvement } = building
  if (!improvement) {
    return null
  }

  const { growth, current, amount, availableToday, affordable } = improvement
  const labelKey = growth
    ? 'buildingPrice.weeklyGrowth'
    : 'buildingPrice.dailyGold'
  const label = readMessage(labelKey, language)
  const actionLabel = readMessage('buildingPrice.improve', language)
  const resultLabel = `+${current} → +${current + amount}`
  const disabled = !state.turn || !availableToday || !affordable
  const rows = artwork.costRows(state, improvement)

  return {
    kind: 'improvement',
    label,
    rows,
    actionLabel,
    resultLabel,
    disabled,
  }
}

function buildingAvailability(
  { turn }: ConstructionState,
  building: ConstructionBuilding,
  language: Language,
): string {
  if (building.built) {
    return readMessage('buildingPrice.alreadyBuilt', language)
  }

  const ready = building.allowed && turn
  if (ready) {
    return readMessage('buildingPrice.ready', language)
  }

  const status = isLocked(building)
    ? 'buildingList.locked'
    : 'buildingPrice.unavailable'

  return readMessage(status, language)
}

export function buildingSideInfo(
  artwork: BuildingArtwork,
  state: ConstructionState,
  building: ConstructionBuilding,
  creatureName: string | undefined,
): TownBuildingSideInfo {
  const language = getLanguage()
  const dockCost = !building.built && !nextBuildingPrerequisite(state, building)
  const availability = buildingAvailability(state, building, language)
  const price = buildingPrice(artwork, state, building, language)
  const label = readMessage('buildingCompletion.label', language)
  const completion = creatureName === undefined ? null : { label, creatureName }

  return { availability, dockCost, price, completion }
}
