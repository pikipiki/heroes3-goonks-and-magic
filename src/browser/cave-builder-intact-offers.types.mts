export interface SalvagedMaterial {
  readonly amount: number
  readonly material: string | undefined
}

export interface OccupiedBuilding {
  readonly occupants: number
  readonly evacuationGold: number
  readonly fightEnabled: boolean
}

export interface IntactBuildingOffer {
  readonly selection: number
  readonly name: string | undefined
  readonly gold: number
  readonly minimumExperience: number | undefined
  readonly minimumArmyHealth: number | undefined
  readonly salvage: readonly SalvagedMaterial[]
  readonly reason: string | undefined
  readonly enabled: boolean
  readonly occupation: OccupiedBuilding | null
  readonly grailGold: number | null
}
