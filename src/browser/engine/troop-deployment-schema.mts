import {
  array,
  boolean,
  exactOptional,
  nullable,
  number,
  object,
  string,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const LAST_ARMY_SLOT = 6
const LAST_DIRECTION = 7

function integerBetween(
  minimum: number,
  maximum = Number.MAX_SAFE_INTEGER,
): ReturnType<typeof number> {
  return number().check((input) => {
    const { value } = input
    const inRange = value >= minimum && value <= maximum

    if (!Number.isSafeInteger(value) || !inRange) {
      input.issues.push({
        code: 'custom',
        input: value,
      })
    }
  })
}

const quantity = integerBetween(0)
const coordinate = integerBetween(Number.MIN_SAFE_INTEGER)
const deploymentTroopSchema = object({
  slot: integerBetween(0, LAST_ARMY_SLOT),
  name: string(),
  count: quantity,
  maximum: quantity,
})
const deploymentTargetSchema = object({
  direction: integerBetween(0, LAST_DIRECTION),
  x: coordinate,
  y: coordinate,
  available: boolean(),
})

export const troopDeploymentSchema = object({
  heroId: quantity,
  revision: quantity,
  troops: exactOptional(nullable(array(deploymentTroopSchema))),
  targets: array(deploymentTargetSchema),
})

export type TroopDeploymentPayload = Infer<typeof troopDeploymentSchema>
