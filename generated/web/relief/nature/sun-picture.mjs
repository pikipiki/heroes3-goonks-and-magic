import { createProgram } from '../graphics/programs.mjs'
import { crossVector, dotVector, unitVector } from './vectors.mjs'
import { LAND_DEPTH_SHADER } from './shaders/land-shaders.mjs'
const PICTURE_SIZE = 2048
const MATERIAL_UNIT = 0
const UPRIGHT = [0, 1, 0]
function rowOf(axis, centre, reach) {
  const [across, upward, away] = axis
  const start = -dotVector(axis, centre)
  return [across / reach, upward / reach, away / reach, start / reach]
}
export function sunRows(towardsSun, { centre, breadth, depth }) {
  const right = unitVector(crossVector(UPRIGHT, towardsSun))
  const upward = crossVector(towardsSun, right)
  const [sunAcross, sunUpward, sunAway] = towardsSun
  const forward = [-sunAcross, -sunUpward, -sunAway]
  return [
    rowOf(right, centre, breadth),
    rowOf(upward, centre, breadth),
    rowOf(forward, centre, depth),
  ]
}
export function sendSunRows(context, { locate }, rows) {
  context.uniform4fv(locate('u_sunRows'), rows.flat())
}
function createDepthTexture(context) {
  const { TEXTURE_2D: kind, LINEAR, CLAMP_TO_EDGE } = context
  const texture = context.createTexture()
  context.activeTexture(context.TEXTURE0)
  context.bindTexture(kind, texture)
  context.texStorage2D(
    kind,
    1,
    context.DEPTH_COMPONENT24,
    PICTURE_SIZE,
    PICTURE_SIZE,
  )
  context.texParameteri(kind, context.TEXTURE_MIN_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_MAG_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_WRAP_S, CLAMP_TO_EDGE)
  context.texParameteri(kind, context.TEXTURE_WRAP_T, CLAMP_TO_EDGE)
  context.texParameteri(
    kind,
    context.TEXTURE_COMPARE_MODE,
    context.COMPARE_REF_TO_TEXTURE,
  )
  context.texParameteri(kind, context.TEXTURE_COMPARE_FUNC, context.LEQUAL)
  return texture
}
export function createSunPicture(
  context,
  materials,
  view,
  shader = LAND_DEPTH_SHADER,
) {
  const depth = createProgram(context, shader)
  const texture = createDepthTexture(context)
  const frame = context.createFramebuffer()
  let current = []
  context.bindFramebuffer(context.FRAMEBUFFER, frame)
  context.framebufferTexture2D(
    context.FRAMEBUFFER,
    context.DEPTH_ATTACHMENT,
    context.TEXTURE_2D,
    texture,
    0,
  )
  context.drawBuffers([context.NONE])
  context.readBuffer(context.NONE)
  function turnTo({ towardsSun }) {
    current = sunRows(towardsSun, view)
  }
  function draw(drawing) {
    context.bindFramebuffer(context.FRAMEBUFFER, frame)
    context.viewport(0, 0, PICTURE_SIZE, PICTURE_SIZE)
    context.disable(context.BLEND)
    context.enable(context.DEPTH_TEST)
    context.depthFunc(context.LEQUAL)
    context.depthMask(true)
    context.clearDepth(1)
    context.clear(context.DEPTH_BUFFER_BIT)
    context.useProgram(depth.program)
    context.activeTexture(context.TEXTURE0 + MATERIAL_UNIT)
    context.bindTexture(context.TEXTURE_2D_ARRAY, materials)
    context.uniform1i(depth.locate('u_materials'), MATERIAL_UNIT)
    sendSunRows(context, depth, current)
    drawing.draw()
    context.disable(context.DEPTH_TEST)
  }
  function rows() {
    return current
  }
  return { texture, turnTo, draw, rows }
}
