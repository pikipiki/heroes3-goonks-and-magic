import { createProgram } from '../graphics/programs.mjs'
import { createSpriteList } from '../graphics/sprite-list.mjs'
import { mapShadow } from './map-shadow.mjs'
import {
  SMOKE_SHADER,
  SMOKE_SHADOW_SHADER,
} from './shaders/map-smoke-shaders.mjs'
import { NUMBERS_PER_PUFF } from './volcanoes.mjs'
import type { MapBindings } from './map-bindings.types.mjs'
import type { MapDrawing } from './map-passes.types.mjs'
import type { SmokePass } from './smoke-pass.types.mjs'

export function createSmokePass(
  context: WebGL2RenderingContext,
  { start, useHero }: MapBindings,
): SmokePass {
  const smoke = createProgram(context, SMOKE_SHADER)
  const shadow = createProgram(context, SMOKE_SHADOW_SHADER)
  const puffs = createSpriteList(context, NUMBERS_PER_PUFF)

  function fill(drawing: MapDrawing): void {
    puffs.fill(drawing.smoke)
  }

  function drawShadow(drawing: MapDrawing): void {
    start(shadow, drawing)
    context.uniform3f(shadow.locate('u_cast'), ...mapShadow(drawing.light))
    puffs.draw()
  }

  function draw(drawing: MapDrawing): void {
    start(smoke, drawing)
    useHero(smoke, drawing)
    puffs.draw()
  }

  return { fill, drawShadow, draw }
}
