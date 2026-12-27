import { getLanguage } from './locale-state.mjs'
import { buildingBlockReason } from './town-building-detail-content.mjs'
import {
  displayName,
  isGrail,
  nextBuildingPrerequisite,
} from './town-building-model.mjs'
import { readMessage } from './ui/mui-runtime.mjs'
const EMPTY_COST = []
function commandLabel({ construction }, building) {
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
export function buildingDock(artwork, view, state, building) {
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
    }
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
  }
  const cost = building.built ? [] : artwork.costRows(state, building)
  const costLabel = building.built
    ? undefined
    : readMessage('buildingDock.cost', language)
  return { backLabel, action, cost, costLabel }
}
