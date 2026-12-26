function isDeployable({ maximum }) {
  return maximum > 0
}
export function chooseDeploymentSlot(troops, requestedSlot) {
  if (!troops) {
    return undefined
  }
  const deployable = troops.filter(isDeployable)
  const [first] = deployable
  if (!first) {
    return undefined
  }
  const requested = deployable.some((troop) => troop.slot === requestedSlot)
  return requested ? requestedSlot : first.slot
}
export function clampDeploymentCount(count, maximum) {
  return Math.max(1, Math.min(count, Math.max(1, maximum)))
}
export function isValidDeploymentCount(count, maximum) {
  const withinRange = count >= 1 && count <= maximum
  return Number.isInteger(count) && withinRange
}
