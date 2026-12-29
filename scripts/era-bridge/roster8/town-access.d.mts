interface CastleTown<Dwelling extends object> {
  creatures: readonly (readonly string[])[]
  hallSlots: readonly (readonly (readonly string[])[])[]
  structures: {
    dwellingUp2Lvl7: Dwelling
  }
}

interface BuildingCost {
  wood: number
  mercury: number
  ore: number
  sulfur: number
  crystal: number
  gems: number
  gold: number
}

interface CastleAccess<Dwelling extends object> {
  'core:castle': {
    town: {
      creatures: string[][]
      hallSlots: string[][][]
      buildingsIcons: string
      structures: {
        dwellingUp3Lvl7: Omit<Dwelling, 'builds' | 'hidden'> & {
          builds: string
          hidden: boolean
        }
      }
      buildings: {
        dwellingUp3Lvl7: {
          id: number
          name: string
          description: string
          upgrades: string
          requires: string[]
          cost: BuildingCost
        }
      }
    }
  }
}

export function readTownBuildingCost(text: string, id: number): BuildingCost
export function castleFourthAccess<Dwelling extends object>(
  town: CastleTown<Dwelling>,
  cfg: string,
): CastleAccess<Dwelling>
