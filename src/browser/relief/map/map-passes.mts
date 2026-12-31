import { createProgram } from '../graphics/programs.mjs'
import { createSpriteList } from '../graphics/sprite-list.mjs'
import { drawInto } from '../graphics/textures.mjs'
import { createMapBindings } from './map-bindings.mjs'
import { mapShadow } from './map-shadow.mjs'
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
import { createSmokePass } from './smoke-pass.mjs'
import { createWeatherPass } from './weather-pass.mjs'
import type { ReliefGraphics } from '../contracts/graphics.types.mjs'
import type { DrawMap, MapDrawing, MapPictures } from './map-passes.types.mjs'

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
  const bindings = createMapBindings(context, pictures)
  const { start, useSprites, useGround, useShade } = bindings
  const smoke = createSmokePass(context, bindings)
  const drawWeather = createWeatherPass(context, bindings)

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
    smoke.drawShadow(drawing)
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
    smoke.fill(drawing)
    drawShadows(drawing)
    drawInto(context, drawing.scene)
    drawGround(drawing)
    drawFlats(drawing)
    drawMist(drawing)
    drawStanding(drawing)
    smoke.draw(drawing)
    drawWeather(drawing)
  }
}
