export function buildingConstructionDisabled(
  hasBuildAction: boolean,
  canBuild: boolean | undefined,
): boolean {
  const isDisabled = !hasBuildAction || !canBuild

  return isDisabled
}
