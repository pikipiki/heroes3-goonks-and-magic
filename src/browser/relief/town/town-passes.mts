import type {
  ReliefGraphics,
  ReliefProgram,
  RenderTarget,
} from '../contracts/graphics.types.mjs'
import type { DayLight } from '../contracts/relief.types.mjs'
import type {
  TownFrame,
  TownItem,
  TownLandTextures,
  TownMist,
  TownTextures,
} from '../contracts/town.types.mjs'
import { createProgram } from '../graphics/programs.mjs'
import { drawInto, readPicture } from '../graphics/textures.mjs'
import {
  BUILDING_SHADER,
  SHADOW_SHADER,
  SPARK_SHADER,
} from './shaders/town-building-shaders.mjs'
import {
  GROUND_SHADER,
  MIST_SHADER,
  SKY_SHADER,
} from './shaders/town-ground-shaders.mjs'
import { createTownBatches } from './town-batches.mjs'

const UNITS = { noise: 0, far: 1, ground: 1, colours: 1, relief: 2, windows: 3 }
const LOWEST_SUN = 0.22
const LONGEST_SHADOW = { across: 1.5, away: 2.2 }
const SHADOW_STRETCH = 0.55
const LEAST_SHADOW = 0.2
const SHADOW_DARKNESS = { day: 0.62, night: 0.5 }

const MISTS: readonly TownMist[] = [
  { distance: 7600, height: 1500, strength: 0.05 },
  { distance: 3100, height: 620, strength: 0.045 },
]

export interface TownPictures {
  readonly land: TownLandTextures
  readonly town: TownTextures
}

export type DrawTown = (
  target: RenderTarget,
  frame: TownFrame,
  pictures: TownPictures,
  sparks: Float32Array,
) => void

function limit(length: number, longest: number): number {
  return Math.min(longest, Math.max(-longest, length)) * SHADOW_STRETCH
}

export function shadowCast({
  towardsSun,
  night,
}: DayLight): readonly [number, number, number] {
  const [across, upward, away] = towardsSun
  const height = Math.max(upward, LOWEST_SUN)
  const { day, night: atNight } = SHADOW_DARKNESS
  const castAway = limit(-away / height, LONGEST_SHADOW.away)

  return [
    limit(-across / height, LONGEST_SHADOW.across),
    castAway || LEAST_SHADOW,
    day + (atNight - day) * night,
  ]
}

function lastOf(items: readonly TownItem[], { distance }: TownMist): number {
  return items.filter(({ place }) => place[2] >= distance).length
}

export function createTownPasses(graphics: ReliefGraphics): DrawTown {
  const { context, drawSquare } = graphics
  const batches = createTownBatches(context)
  const sky = createProgram(context, SKY_SHADER)
  const ground = createProgram(context, GROUND_SHADER)
  const mist = createProgram(context, MIST_SHADER)
  const shadow = createProgram(context, SHADOW_SHADER)
  const building = createProgram(context, BUILDING_SHADER)
  const spark = createProgram(context, SPARK_SHADER)

  function start(program: ReliefProgram, land: TownLandTextures): void {
    context.useProgram(program.program)
    readPicture(context, program, 'u_noise', UNITS.noise, land.noise)
  }

  function drawLand(land: TownLandTextures): void {
    context.disable(context.BLEND)
    start(sky, land)
    readPicture(context, sky, 'u_far', UNITS.far, land.far)
    drawSquare()
    context.enable(context.BLEND)
    context.blendFunc(context.ONE, context.ONE_MINUS_SRC_ALPHA)
    start(ground, land)
    readPicture(context, ground, 'u_ground', UNITS.ground, land.ground)
    drawSquare()
  }

  function readTown(program: ReliefProgram, town: TownTextures): void {
    const { width, height } = town.atlasSize

    readPicture(context, program, 'u_colours', UNITS.colours, town.colours)
    context.uniform2f(program.locate('u_atlasSize'), width, height)
  }

  function drawShadows({ scene }: TownFrame, pictures: TownPictures): void {
    start(shadow, pictures.land)
    readTown(shadow, pictures.town)
    context.uniform3f(shadow.locate('u_cast'), ...shadowCast(scene.light))
    batches.drawItems(0, scene.items.length)
  }

  function drawMist(shown: TownMist, land: TownLandTextures): void {
    const { distance, height, strength } = shown

    start(mist, land)
    context.uniform4f(mist.locate('u_mist'), distance, height, strength, 0)
    drawSquare()
  }

  function drawItems(
    first: number,
    last: number,
    { land, town }: TownPictures,
  ): void {
    if (last > first) {
      start(building, land)
      readTown(building, town)
      readPicture(context, building, 'u_relief', UNITS.relief, town.relief)
      readPicture(context, building, 'u_windows', UNITS.windows, town.windows)
      batches.drawItems(first, last - first)
    }
  }

  return (target, frame, pictures, sparks) => {
    const { items } = frame.scene
    let drawn = 0

    batches.fill(frame)
    drawInto(context, target)
    drawLand(pictures.land)
    drawShadows(frame, pictures)

    for (const shown of MISTS) {
      const last = lastOf(items, shown)

      drawItems(drawn, last, pictures)
      drawMist(shown, pictures.land)
      drawn = last
    }

    drawItems(drawn, items.length, pictures)
    context.useProgram(spark.program)
    context.uniform1f(spark.locate('u_height'), target.height)
    batches.drawSparks(sparks)
  }
}
