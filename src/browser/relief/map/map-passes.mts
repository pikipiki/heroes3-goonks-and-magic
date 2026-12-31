import { createProgram } from '../graphics/programs.mjs'
import { createSpriteList } from '../graphics/sprite-list.mjs'
import { drawInto } from '../graphics/textures.mjs'
import { createMapBindings } from './map-bindings.mjs'
import { NUMBERS_PER_THING } from './map-things.mjs'
import {
  MAP_FOG_SHADER,
  MAP_GROUND_SHADER,
} from './shaders/map-ground-shaders.mjs'
import {
  FLAT_SHADER,
  STANDING_SHADER,
  THING_SHADOW_SHADER,
} from './shaders/map-thing-shaders.mjs'
import type { ReliefGraphics } from '../contracts/graphics.types.mjs'
import type { DayLight } from '../contracts/relief.types.mjs'
import type { DrawMap, MapDrawing, MapPictures } from './map-passes.types.mjs'

const LOWEST_SUN = 0.5
const SHADOW_STRETCH = 0.66
const SHADOW_DARKNESS = { day: 0.82, night: 0.6 }

export function mapShadow({
  towardsSun,
  night,
}: DayLight): readonly [number, number, number] {
  const [across, upward, away] = towardsSun
  const stretch = SHADOW_STRETCH / Math.max(upward, LOWEST_SUN)
  const { day: byDay, night: atNight } = SHADOW_DARKNESS

  return [-across * stretch, -away * stretch, byDay + (atNight - byDay) * night]
}

export function createMapPasses(
  { context, drawSquare }: ReliefGraphics,
  pictures: MapPictures,
): DrawMap {
  const ground = createProgram(context, MAP_GROUND_SHADER)
  const cloud = createProgram(context, MAP_FOG_SHADER)
  const flatThing = createProgram(context, FLAT_SHADER)
  const standingThing = createProgram(context, STANDING_SHADER)
  const shadow = createProgram(context, THING_SHADOW_SHADER)
  const flatList = createSpriteList(context, NUMBERS_PER_THING)
  const standingList = createSpriteList(context, NUMBERS_PER_THING)
  const { start, useSprites, useGround, useShade } = createMapBindings(
    context,
    pictures,
  )

  function drawShadows(drawing: MapDrawing): void {
    drawInto(context, drawing.shade)
    context.clearColor(0, 0, 0, 0)
    context.clear(context.COLOR_BUFFER_BIT)
    context.enable(context.BLEND)
    context.blendEquation(context.MAX)
    start(shadow, drawing)
    useSprites(shadow)
    context.uniform3f(shadow.locate('u_cast'), ...mapShadow(drawing.light))
    standingList.draw()
    context.blendEquation(context.FUNC_ADD)
  }

  function drawGround(drawing: MapDrawing): void {
    context.disable(context.BLEND)
    start(ground, drawing)
    useGround(ground)
    useShade(ground, drawing)
    drawSquare()
  }

  function drawFlats(drawing: MapDrawing): void {
    context.enable(context.BLEND)
    context.blendFunc(context.ONE, context.ONE_MINUS_SRC_ALPHA)
    start(flatThing, drawing)
    useSprites(flatThing)
    useShade(flatThing, drawing)
    flatList.draw()
  }

  function drawMist(drawing: MapDrawing): void {
    start(cloud, drawing)
    drawSquare()
  }

  function drawStanding(drawing: MapDrawing): void {
    start(standingThing, drawing)
    useSprites(standingThing)
    standingList.draw()
  }

  return (drawing) => {
    flatList.fill(drawing.flat)
    standingList.fill(drawing.standing)
    drawShadows(drawing)
    drawInto(context, drawing.scene)
    drawGround(drawing)
    drawFlats(drawing)
    drawMist(drawing)
    drawStanding(drawing)
  }
}
