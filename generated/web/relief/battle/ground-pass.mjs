import { createProgram } from '../graphics/programs.mjs'
import { readPicture } from '../graphics/textures.mjs'
import { createLandPasses } from './land-passes.mjs'
import { BATTLE_GROUND_SHADER } from './shaders/battle-ground-shaders.mjs'
const UNITS = { noise: 0, landscape: 1, obstacles: 2, marks: 3 }
const LOOKS = [undefined, 'snow', 'lava', 'cave']
export function createGroundPass({ context, drawSquare }, noise) {
  const ground = createProgram(context, BATTLE_GROUND_SHADER)
  const land = createLandPasses(context, noise)
  function follow(view, light) {
    land.follow(view, light)
  }
  function draw(view, { landscape, obstacles, marks }) {
    const look = Math.max(0, LOOKS.indexOf(view.kind))
    context.disable(context.BLEND)
    context.depthMask(true)
    context.clear(context.DEPTH_BUFFER_BIT)
    context.useProgram(ground.program)
    context.uniform1f(ground.locate('u_land'), look)
    context.uniform1f(ground.locate('u_siege'), Number(Boolean(view.siege)))
    readPicture(context, ground, 'u_noise', UNITS.noise, noise)
    readPicture(
      context,
      ground,
      'u_landscape',
      UNITS.landscape,
      landscape.texture,
    )
    readPicture(
      context,
      ground,
      'u_obstacles',
      UNITS.obstacles,
      obstacles.texture,
    )
    readPicture(context, ground, 'u_marks', UNITS.marks, marks.texture)
    land.readSun(ground)
    drawSquare()
    context.enable(context.DEPTH_TEST)
    context.depthFunc(context.LEQUAL)
    land.draw(view)
    context.depthMask(false)
  }
  return { follow, draw }
}
