import { getLanguage } from './locale-state.mjs'
import { buildingBlockReason } from './town-building-detail-content.mjs'
import {
  displayName,
  isGrail,
  nextBuildingPrerequisite,
} from './town-building-model.mjs'
import { readMessage } from './ui/mui-runtime.mjs'

import type { TownBuildingDockProps } from '../components/town/TownBuildingDock/TownBuildingDock.types.js'
import type { BuildingArtwork } from './town-building-artwork.mjs'
import type {
  ConstructionBuilding,
  ConstructionState,
  ConstructionView,
} from './town-building-model.mjs'

const EMPTY_COST: TownBuildingDockProps['cost'] = []

function commandLabel(
  { construction }: ConstructionView,
  building: ConstructionBuilding,
): string {
  const language = getLanguage()
  if (construction === building.id) {
    return readMessage('buildingDock.pending', language)
  }

  if (building.built) {
    return readMessage('buildingDock.view', language)
  }

  const action = isGrail(building)
    ? 'buildingDock.installGrail'
    : 'buildingDock.build'

  return readMessage(action, language)
}

export function buildingDock(
  artwork: BuildingArtwork,
  view: ConstructionView,
  state: ConstructionState,
  building: ConstructionBuilding,
): TownBuildingDockProps {
  const language = getLanguage()
  const backLabel = readMessage('buildingDock.back', language)
  if (view.unlockRoute && building.built) {
    return {
      backLabel,
      action: undefined,
      cost: EMPTY_COST,
      costLabel: undefined,
    }
  }

  const prerequisite = nextBuildingPrerequisite(state, building)
  if (prerequisite) {
    const goTo = readMessage('buildingDock.goTo', language)
    const label = `${goTo} ${displayName(prerequisite)} ›`
    const action = {
      kind: 'prerequisite',
      buildingId: prerequisite.id,
      label,
    } satisfies TownBuildingDockProps['action']

    return { backLabel, action, cost: EMPTY_COST, costLabel: undefined }
  }

  const disabled =
    Boolean(buildingBlockReason(state, building)) ||
    view.construction !== undefined
  const label = commandLabel(view, building)
  const action = {
    kind: 'construction',
    label,
    disabled,
  } satisfies TownBuildingDockProps['action']
  const cost = building.built ? [] : artwork.costRows(state, building)
  const costLabel = building.built
    ? undefined
    : readMessage('buildingDock.cost', language)

  return { backLabel, action, cost, costLabel }
}
