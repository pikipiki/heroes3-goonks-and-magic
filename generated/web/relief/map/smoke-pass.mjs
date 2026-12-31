import { createProgram } from '../graphics/programs.mjs'
import { createSpriteList } from '../graphics/sprite-list.mjs'
import { mapShadow } from './map-shadow.mjs'
import {
  SMOKE_SHADER,
  SMOKE_SHADOW_SHADER,
} from './shaders/map-smoke-shaders.mjs'
import { NUMBERS_PER_PUFF } from './volcanoes.mjs'
export function createSmokePass(context, { start, useHero }) {
  const smoke = createProgram(context, SMOKE_SHADER)
  const shadow = createProgram(context, SMOKE_SHADOW_SHADER)
  const puffs = createSpriteList(context, NUMBERS_PER_PUFF)
  function fill(drawing) {
    puffs.fill(drawing.smoke)
  }
  function drawShadow(drawing) {
    start(shadow, drawing)
    context.uniform3f(shadow.locate('u_cast'), ...mapShadow(drawing.light))
    puffs.draw()
  }
  function draw(drawing) {
    start(smoke, drawing)
    useHero(smoke, drawing)
    puffs.draw()
  }
  return { fill, drawShadow, draw }
}
