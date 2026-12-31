import { createProgram } from '../graphics/programs.mjs'
import { drawInto, readPicture } from '../graphics/textures.mjs'
import {
  BUILDING_SHADER,
  SHADOW_SHADER,
  SPARK_SHADER,
} from './shaders/town-building-shaders.mjs'
import { MIST_SHADER, SKY_SHADER } from './shaders/town-sky-shaders.mjs'
import { createTownBatches } from './town-batches.mjs'
import type { DrawTown, TownPassPlaces } from './town-passes.types.mjs'
import type {
  ReliefGraphics,
  ReliefProgram,
} from '../contracts/graphics.types.mjs'
import type { DayLight } from '../contracts/relief.types.mjs'
import type {
  AirStrength,
  TownFrame,
  TownItem,
  TownMist,
  TownTextures,
} from '../contracts/town.types.mjs'

const UNITS = { noise: 0, far: 1, colours: 1, relief: 2, windows: 3 }
const LOWEST_SUN = 0.22
const LONGEST_SHADOW = { across: 1.5, away: 2.2 }
const SHADOW_STRETCH = 0.55
const LEAST_SHADOW = 0.2
const SHADOW_DARKNESS = { day: 0.62, night: 0.5 }

const OPEN_AIR: AirStrength = { heat: 0, openness: 1, cloudTint: 0 }

const MISTS: readonly TownMist[] = [
  { distance: 7600, height: 1500, strength: 0.05 },
  { distance: 3100, height: 620, strength: 0.045 },
]

function limit(length: number, longest: number): number {
  return Math.min(longest, Math.max(-longest, length)) * SHADOW_STRETCH
}

export function shadowCast({
  towardsSun,
  night,
}: DayLight): readonly [number, number, number] {
  const [across, upward, away] = towardsSun
  const height = Math.max(upward, LOWEST_SUN)
  const { day: byDay, night: atNight } = SHADOW_DARKNESS
  const castAway = limit(-away / height, LONGEST_SHADOW.away)

  return [
    limit(-across / height, LONGEST_SHADOW.across),
    castAway || LEAST_SHADOW,
    byDay + (atNight - byDay) * night,
  ]
}

function lastOf(items: readonly TownItem[], { distance }: TownMist): number {
  return items.filter(({ place }) => place[2] >= distance).length
}

export function createTownPasses(
  graphics: ReliefGraphics,
  { land, noise }: TownPassPlaces,
  { heat, openness, cloudTint }: AirStrength = OPEN_AIR,
): DrawTown {
  const { context, drawSquare } = graphics
  const batches = createTownBatches(context)
  const skyProgram = createProgram(context, SKY_SHADER)
  const mist = createProgram(context, MIST_SHADER)
  const shadow = createProgram(context, SHADOW_SHADER)
  const building = createProgram(context, BUILDING_SHADER)
  const spark = createProgram(context, SPARK_SHADER)

  function start(program: ReliefProgram): void {
    context.useProgram(program.program)
    context.uniform3f(program.locate('u_air'), heat, openness, cloudTint)
    readPicture(context, program, 'u_noise', UNITS.noise, noise)
  }

  function drawSky(farLand: WebGLTexture): void {
    context.disable(context.BLEND)
    start(skyProgram)
    readPicture(context, skyProgram, 'u_far', UNITS.far, farLand)
    drawSquare()
  }

  function readTown(program: ReliefProgram, town: TownTextures): void {
    const { width, height } = town.atlasSize

    readPicture(context, program, 'u_colours', UNITS.colours, town.colours)
    context.uniform2f(program.locate('u_atlasSize'), width, height)
  }

  function drawShadows({ scene }: TownFrame, town: TownTextures): void {
    start(shadow)
    readTown(shadow, town)
    context.uniform3f(shadow.locate('u_cast'), ...shadowCast(scene.light))
    batches.drawItems(0, scene.items.length)
  }

  function drawMist(shown: TownMist): void {
    const { distance, height, strength } = shown

    start(mist)
    context.uniform4f(mist.locate('u_mist'), distance, height, strength, 0)
    drawSquare()
  }

  function drawItems(first: number, last: number, town: TownTextures): void {
    if (last > first) {
      start(building)
      readTown(building, town)
      readPicture(context, building, 'u_relief', UNITS.relief, town.relief)
      readPicture(context, building, 'u_windows', UNITS.windows, town.windows)
      batches.drawItems(first, last - first)
    }
  }

  return (target, frame, { paintings, town }, sparks) => {
    const { items } = frame.scene
    let drawn = 0

    batches.fill(frame)
    drawInto(context, target)
    drawSky(paintings.far)
    land.draw(paintings.ground)
    drawShadows(frame, town)

    for (const shown of MISTS) {
      const last = lastOf(items, shown)

      drawItems(drawn, last, town)
      drawMist(shown)
      drawn = last
    }

    drawItems(drawn, items.length, town)
    context.useProgram(spark.program)
    context.uniform1f(spark.locate('u_height'), target.height)
    batches.drawSparks(sparks)
  }
}
