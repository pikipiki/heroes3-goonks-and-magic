import { createGroundMesh } from './ground-mesh.mjs'
import { createPlantMesh } from './plant-forms.mjs'
import { siteBoxes } from './site-boxes.mjs'
import { createGroundAt } from './town-ground.mjs'
import { standsOnIslets, standsOnLand } from './town-stands.mjs'
import type {
  PlantGroup,
  StandingPlant,
  TownLand,
  TownVolumes,
} from './town-land.types.mjs'
import type { ReliefQuality } from '../../contracts/relief.types.mjs'
import type { TownScenery, TownSheet } from '../../contracts/town.types.mjs'

const SHARES: Readonly<Record<ReliefQuality, number>> = { high: 1, light: 0.5 }

export function packStands(stands: readonly StandingPlant[]): Float32Array {
  const numbers = stands.flatMap(({ place, scale, stretch, turn, tint }) => [
    ...place,
    scale,
    Math.sin(turn),
    1 - Math.cos(turn),
    stretch - 1,
    tint,
  ])

  return new Float32Array(numbers)
}

export function createTownVolumes(
  land: TownLand,
  scenery: TownScenery,
  { areas }: TownSheet,
  quality: ReliefQuality,
): TownVolumes {
  const sites = siteBoxes(scenery, areas)
  const groundAt = createGroundAt(land.ground, sites)
  const ground = createGroundMesh(groundAt, quality)
  const boxes = [...sites.values()]
  const planted = standsOnLand(land, groundAt, boxes, SHARES[quality])
  const stands = [...planted, ...standsOnIslets(land.islets ?? [])]
  const families = new Map<string, StandingPlant[]>()

  for (const standing of stands) {
    const name = `${standing.plant}-${standing.variant}`
    const family = families.get(name) ?? []

    family.push(standing)
    families.set(name, family)
  }

  const groups = [...families.values()].flatMap((family) => {
    return family.slice(0, 1).map(({ plant, variant }): PlantGroup => {
      const mesh = createPlantMesh(plant, variant, land.flora)
      const packed = packStands(family)

      return { mesh, stands: packed }
    })
  })

  return { ground, groups }
}
