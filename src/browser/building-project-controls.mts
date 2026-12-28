import type { BuildingProjectControls } from './building-project-controls.types.mjs'

export function buildingProjectControls(
  selected: boolean,
  hasSelectionCallback: boolean,
  hasBuildCallback: boolean,
  canBuild: boolean,
): BuildingProjectControls {
  const selectionDisabled = !hasSelectionCallback
  const buildDisabled = !hasBuildCallback || !canBuild

  return { selected, selectionDisabled, buildDisabled }
}
