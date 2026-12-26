import type {
  IntactBuildingOffer,
  OccupiedBuilding,
  SalvagedMaterial,
} from './cave-builder-intact-offers.types.mjs'
import type { BuilderBuilding } from './engine/cave-builder-schema.mjs'

export const MATERIALS = [
  'Bois',
  'Mercure',
  'Minerai',
  'Soufre',
  'Cristal',
  'Gemmes',
]

function salvagedMaterials(salvage: readonly number[]): SalvagedMaterial[] {
  const recovered: SalvagedMaterial[] = []
  for (const [materialIndex, amount] of salvage.entries()) {
    if (amount) {
      recovered.push({ amount, material: MATERIALS[materialIndex] })
    }
  }

  return recovered
}

function occupiedBuilding(building: BuilderBuilding): OccupiedBuilding | null {
  const { occupants } = building
  if (!occupants) {
    return null
  }

  const evacuationGold = Number(building.evacuationGold)
  const fightEnabled = building.fightEnabled === true

  return { occupants, evacuationGold, fightEnabled }
}

export function intactBuildingOffer(
  building: BuilderBuilding,
): IntactBuildingOffer {
  const { name, minimumExperience, minimumArmyHealth, reason } = building
  const selection = building.building
  const gold = Number(building.gold)
  const salvage = salvagedMaterials(building.salvage ?? [])
  const enabled = building.enabled === true
  const occupation = occupiedBuilding(building)
  const grailGold = building.recoverGrailAvailable
    ? Number(building.recoverGrailGold)
    : null

  return {
    selection,
    name,
    gold,
    minimumExperience,
    minimumArmyHealth,
    salvage,
    reason,
    enabled,
    occupation,
    grailGold,
  }
}
