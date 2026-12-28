const FILLED_VARIANT = 'filled'
const OUTLINED_VARIANT = 'outlined'
export function buildingPrerequisiteVariant(hasMet) {
  if (hasMet) {
    return FILLED_VARIANT
  }
  return OUTLINED_VARIANT
}
