import type { DeploymentTroopChoice } from './troop-deployment-selection.types.mjs'

function isDeployable({ maximum }: DeploymentTroopChoice): boolean {
  return maximum > 0
}

export function chooseDeploymentSlot(
  troops: readonly DeploymentTroopChoice[] | null | undefined,
  requestedSlot: number,
): number | undefined {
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

export function clampDeploymentCount(count: number, maximum: number): number {
  return Math.max(1, Math.min(count, Math.max(1, maximum)))
}

export function isValidDeploymentCount(
  count: number,
  maximum: number,
): boolean {
  const withinRange = count >= 1 && count <= maximum

  return Number.isInteger(count) && withinRange
}
