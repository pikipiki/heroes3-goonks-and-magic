export const MATERIALS = [
  'Bois',
  'Mercure',
  'Minerai',
  'Soufre',
  'Cristal',
  'Gemmes',
]
function salvagedMaterials(salvage) {
  const recovered = []
  for (const [materialIndex, amount] of salvage.entries()) {
    if (amount) {
      recovered.push({ amount, material: MATERIALS[materialIndex] })
    }
  }
  return recovered
}
function occupiedBuilding(building) {
  const { occupants } = building
  if (!occupants) {
    return null
  }
  const evacuationGold = Number(building.evacuationGold)
  const fightEnabled = building.fightEnabled === true
  return { occupants, evacuationGold, fightEnabled }
}
export function intactBuildingOffer(building) {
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
