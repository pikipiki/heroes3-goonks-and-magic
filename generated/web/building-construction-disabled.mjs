export function buildingConstructionDisabled(hasBuildAction, canBuild) {
  const isDisabled = !hasBuildAction || !canBuild
  return isDisabled
}
