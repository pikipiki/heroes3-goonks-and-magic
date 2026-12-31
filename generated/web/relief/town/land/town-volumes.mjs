import { createGroundMesh } from './ground-mesh.mjs'
import { createPlantMesh } from './plant-forms.mjs'
import { siteBoxes } from './site-boxes.mjs'
import { createGroundAt } from './town-ground.mjs'
import { standsOnIslets, standsOnLand } from './town-stands.mjs'
const SHARES = { high: 1, light: 0.5 }
export function packStands(stands) {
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
export function createTownVolumes(land, scenery, { areas }, quality) {
  const sites = siteBoxes(scenery, areas)
  const groundAt = createGroundAt(land.ground, sites)
  const ground = createGroundMesh(groundAt, quality)
  const boxes = [...sites.values()]
  const planted = standsOnLand(land, groundAt, boxes, SHARES[quality])
  const stands = [...planted, ...standsOnIslets(land.islets ?? [])]
  const families = new Map()
  for (const standing of stands) {
    const name = `${standing.plant}-${standing.variant}`
    const family = families.get(name) ?? []
    family.push(standing)
    families.set(name, family)
  }
  const groups = [...families.values()].flatMap((family) => {
    return family.slice(0, 1).map(({ plant, variant }) => {
      const mesh = createPlantMesh(plant, variant, land.flora)
      const packed = packStands(family)
      return { mesh, stands: packed }
    })
  })
  return { ground, groups }
}
