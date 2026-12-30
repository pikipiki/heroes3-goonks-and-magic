import type {
  PixelPicture,
  ReliefGraphics,
} from '../contracts/graphics.types.mjs'
import { createProgram } from './programs.mjs'
import { ENLARGE_SHADER } from './shaders/enlarge-shader.mjs'
import {
  createPicture,
  createTarget,
  drawInto,
  readPicture,
} from './textures.mjs'

export interface EnlargeOptions {
  readonly crisp: number
  readonly wrap?: GLenum
}

export function createEnlarge({
  context,
  drawSquare,
}: ReliefGraphics): (
  picture: PixelPicture,
  options: EnlargeOptions,
) => WebGLTexture {
  const enlarging = createProgram(context, ENLARGE_SHADER)

  return (picture, { crisp, wrap = context.CLAMP_TO_EDGE }) => {
    const { width, height } = picture
    const size = { width: width * 2, height: height * 2 }
    const original = createPicture(context, picture, { mipmaps: false })
    const target = createTarget(context, size, { mipmaps: true })

    context.disable(context.BLEND)
    context.useProgram(enlarging.program)
    drawInto(context, target)
    readPicture(context, enlarging, 'u_picture', 0, original)
    context.uniform1f(enlarging.locate('u_crisp'), crisp)
    drawSquare()
    context.deleteTexture(original)
    context.deleteFramebuffer(target.frame)
    context.bindTexture(context.TEXTURE_2D, target.texture)
    context.generateMipmap(context.TEXTURE_2D)
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_S, wrap)
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, wrap)

    return target.texture
  }
}
