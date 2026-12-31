import { createProgram } from '../graphics/programs.mjs'
import { readPicture } from '../graphics/textures.mjs'
import { createLandDrawing } from '../nature/land-drawing.mjs'
import { createMaterialTexture } from '../nature/material-texture.mjs'
import { LAND_SHADER } from '../nature/shaders/land-shaders.mjs'
import { createSunPicture, sendSunRows } from '../nature/sun-picture.mjs'
import { createBattleLand } from './battle-land.mjs'
import type { LandDrawing, SunView } from '../nature/land-graphics.types.mjs'
import type { LandMesh } from '../nature/nature.types.mjs'
import type { LandKind } from '../contracts/battle.types.mjs'
import type { ReliefProgram } from '../contracts/graphics.types.mjs'
import type { DayLight, Vector } from '../contracts/relief.types.mjs'
import type { KeptPlace, LandPasses, LandView } from './land-passes.types.mjs'

const NOISE_UNIT = 0
const MATERIAL_UNIT = 5
const SUN_UNIT = 6
const KEPT_LIMIT = 4
const NUMBERS_PER_PLACE = 4
const LIGHT_SHARE = 0.5
const NEAR_FADE = { hidden: 0.58, shown: 0.74 }
const TARGET_DISTANCE: Vector = [400, 0, 312]
const NO_LAND: LandMesh = {
  points: new ArrayBuffer(0),
  triangles: new Uint32Array(0),
}
const SUN_VIEW: SunView = {
  centre: [390, 60, 322],
  breadth: 860,
  depth: 1800,
}
const COVERS: Readonly<
  Record<LandKind, readonly [number, number, number, number]>
> = {
  grass: [0.1, 0.16, 0.04, 0.45],
  dirt: [0.2, 0.15, 0.06, 0.3],
  sand: [0.62, 0.42, 0.22, 0.4],
  snow: [0.8, 0.86, 0.96, 0.85],
  swamp: [0.07, 0.13, 0.03, 0.8],
  rough: [0.24, 0.22, 0.14, 0.3],
  cave: [0, 0, 0, 0],
  lava: [0.05, 0.045, 0.05, 0.8],
}

function keptNumbers(kept: readonly KeptPlace[]): Float32Array {
  const numbers = new Float32Array(KEPT_LIMIT * NUMBERS_PER_PLACE)

  for (const [index, { place, radius }] of kept
    .slice(0, KEPT_LIMIT)
    .entries()) {
    numbers.set([...place, radius], index * NUMBERS_PER_PLACE)
  }

  return numbers
}

export function createLandPasses(
  context: WebGL2RenderingContext,
  noise: WebGLTexture,
): LandPasses {
  const land = createProgram(context, LAND_SHADER)
  const materials = createMaterialTexture(context)
  const sunlight = createSunPicture(context, materials, SUN_VIEW)
  let drawing: LandDrawing = createLandDrawing(context, NO_LAND)
  let shown = ''
  let shownSun = ''

  function follow(view: LandView, light: DayLight): void {
    const { kind, isSiege, isWide, isHigh } = view
    const wanted = `${kind}-${isSiege}-${isWide}-${isHigh}`
    const wantedSun = `${wanted}-${light.towardsSun.join()}`

    if (wanted !== shown) {
      const share = isHigh ? 1 : LIGHT_SHARE
      const choice = { isSiege, isWide, share }
      const mesh = kind ? createBattleLand({ ...choice, kind }) : NO_LAND

      drawing.remove()
      drawing = createLandDrawing(context, mesh)
      shown = wanted
    }

    if (wantedSun !== shownSun) {
      sunlight.turnTo(light)
      sunlight.draw(drawing)
      shownSun = wantedSun
    }
  }

  function readSun(program: ReliefProgram): void {
    readPicture(context, program, 'u_sunPicture', SUN_UNIT, sunlight.texture)
    sendSunRows(context, program, sunlight.rows())
  }

  function draw({ kind, camera, kept }: LandView): void {
    if (!kind) {
      return
    }

    const { place, forward } = camera
    const distance = forward.reduce((total, part, axis) => {
      return total + part * ((TARGET_DISTANCE[axis] ?? 0) - (place[axis] ?? 0))
    }, 0)

    context.useProgram(land.program)
    readPicture(context, land, 'u_noise', NOISE_UNIT, noise)
    context.activeTexture(context.TEXTURE0 + MATERIAL_UNIT)
    context.bindTexture(context.TEXTURE_2D_ARRAY, materials)
    context.uniform1i(land.locate('u_materials'), MATERIAL_UNIT)
    readSun(land)
    context.uniform4f(land.locate('u_cover'), ...COVERS[kind])
    context.uniform2f(
      land.locate('u_nearFade'),
      distance * NEAR_FADE.hidden,
      distance * NEAR_FADE.shown,
    )
    context.uniform1f(land.locate('u_lava'), kind === 'lava' ? 1 : 0)
    context.uniform4fv(land.locate('u_kept'), keptNumbers(kept))
    drawing.draw()
  }

  return { follow, readSun, draw }
}
