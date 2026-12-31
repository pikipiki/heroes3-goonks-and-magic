import { createProgram } from '../../graphics/programs.mjs'
import { readPicture } from '../../graphics/textures.mjs'
import { createLandDrawing } from '../../nature/land-drawing.mjs'
import { createMaterialTexture } from '../../nature/material-texture.mjs'
import { createSunPicture, sendSunRows } from '../../nature/sun-picture.mjs'
import {
  TOWN_DEPTH_SHADER,
  TOWN_LAND_SHADER,
  TOWN_PLANT_SHADER,
} from '../shaders/town-land-shaders.mjs'
import type { TownLandPasses } from './town-land-passes.types.mjs'
import type {
  LiquidKind,
  TownGround,
  TownLand,
  TownVolumes,
} from './town-land.types.mjs'
import type { LandDrawing, SunView } from '../../nature/land-graphics.types.mjs'
import type { AirStrength } from '../../contracts/town.types.mjs'
import type { ReliefProgram } from '../../contracts/graphics.types.mjs'
import type { Colour, DayLight, Vector } from '../../contracts/relief.types.mjs'

const UNITS = { noise: 0, materials: 5, sun: 6 }
const SUN_VIEW: SunView = {
  centre: [0, 200, 4700],
  breadth: 4300,
  depth: 9000,
}
const OPEN_AIR: AirStrength = { heat: 0, openness: 1, cloudTint: 0 }
const LOWEST_SUN = 0.42
const LIQUIDS: Readonly<Record<LiquidKind, number>> = {
  water: 0,
  lava: 1,
  cloud: 2,
}
const NO_LIQUID = -1

export function raisedSun([across, upward, away]: Vector): Vector {
  const height = Math.max(LOWEST_SUN, upward)
  const length = Math.hypot(across, height, away)

  return [across / length, height / length, away / length]
}

function sendGround(
  context: WebGL2RenderingContext,
  { locate }: ReliefProgram,
  { paint, liquid }: TownGround,
): void {
  function sendColour(name: string, colour: Colour, extra = 0): void {
    context.uniform4f(locate(name), ...colour, extra)
  }

  const kind = liquid ? LIQUIDS[liquid.kind] : NO_LIQUID

  sendColour('u_lower', paint.lower, paint.cracks)
  sendColour('u_upper', paint.upper)
  sendColour('u_cliff', paint.cliff, paint.bands)
  sendColour('u_crest', paint.crest, paint.crestFrom)
  sendColour('u_path', paint.path)
  sendColour('u_liquid', liquid?.colour ?? paint.lower, kind)
}

function drawEach(drawings: readonly LandDrawing[]): void {
  for (const drawing of drawings) {
    drawing.draw()
  }
}

function startDepth(context: WebGL2RenderingContext): void {
  context.disable(context.BLEND)
  context.enable(context.DEPTH_TEST)
  context.depthFunc(context.LEQUAL)
  context.depthMask(true)
  context.clear(context.DEPTH_BUFFER_BIT)
}

function leaveDepth(context: WebGL2RenderingContext): void {
  context.disable(context.DEPTH_TEST)
  context.depthMask(false)
  context.enable(context.BLEND)
  context.blendFunc(context.ONE, context.ONE_MINUS_SRC_ALPHA)
}

export function createTownLandPasses(
  context: WebGL2RenderingContext,
  noise: WebGLTexture,
  { ground, cover }: TownLand,
  { heat, openness, cloudTint }: AirStrength = OPEN_AIR,
): TownLandPasses {
  const plantProgram = createProgram(context, TOWN_PLANT_SHADER)
  const landProgram = createProgram(context, TOWN_LAND_SHADER)
  const materials = createMaterialTexture(context)
  const sunlight = createSunPicture(
    context,
    materials,
    SUN_VIEW,
    TOWN_DEPTH_SHADER,
  )
  let grounds: readonly LandDrawing[] = []
  let plants: readonly LandDrawing[] = []
  let shownSun = ''

  function fill(volumes: TownVolumes): void {
    for (const drawing of [...grounds, ...plants]) {
      drawing.remove()
    }

    grounds = [createLandDrawing(context, volumes.ground)]
    plants = volumes.groups.map(({ mesh, stands }) => {
      return createLandDrawing(context, mesh, stands)
    })
    shownSun = ''
  }

  function drawAll(): void {
    drawEach(grounds)
    drawEach(plants)
  }

  function follow(light: DayLight): void {
    const towardsSun = raisedSun(light.towardsSun)
    const wanted = towardsSun.join()

    if (wanted !== shownSun) {
      sunlight.turnTo({ ...light, towardsSun })
      sunlight.draw({ draw: drawAll })
      shownSun = wanted
    }
  }

  function start(program: ReliefProgram): void {
    context.useProgram(program.program)
    context.uniform3f(program.locate('u_air'), heat, openness, cloudTint)
    readPicture(context, program, 'u_noise', UNITS.noise, noise)
    context.activeTexture(context.TEXTURE0 + UNITS.materials)
    context.bindTexture(context.TEXTURE_2D_ARRAY, materials)
    context.uniform1i(program.locate('u_materials'), UNITS.materials)
    readPicture(context, program, 'u_sunPicture', UNITS.sun, sunlight.texture)
    sendSunRows(context, program, sunlight.rows())
  }

  function draw(): void {
    startDepth(context)
    start(landProgram)
    sendGround(context, landProgram, ground)
    drawEach(grounds)
    start(plantProgram)
    context.uniform4f(
      plantProgram.locate('u_cover'),
      ...cover.colour,
      cover.share,
    )
    drawEach(plants)
    leaveDepth(context)
  }

  return { fill, follow, draw }
}
