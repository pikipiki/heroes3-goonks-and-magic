export function buildingProjectControls(
  selected,
  hasSelectionCallback,
  hasBuildCallback,
  canBuild,
) {
  const selectionDisabled = !hasSelectionCallback
  const buildDisabled = !hasBuildCallback || !canBuild
  return { selected, selectionDisabled, buildDisabled }
}
