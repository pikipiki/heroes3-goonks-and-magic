import type { LiveTexture } from './battle-drawing.types.mjs'
import type { LivePicture } from '../contracts/battle.types.mjs'
import type { PictureOptions } from '../contracts/graphics.types.mjs'

export function createLiveTexture(
  context: WebGL2RenderingContext,
  { mipmaps = false, wrap = context.CLAMP_TO_EDGE }: PictureOptions = {},
): LiveTexture {
  const texture = context.createTexture()
  const { TEXTURE_2D: kind, LINEAR, LINEAR_MIPMAP_LINEAR } = context
  const reduced = mipmaps ? LINEAR_MIPMAP_LINEAR : LINEAR
  let sent: unknown
  let width = 0
  let height = 0

  context.bindTexture(kind, texture)
  context.texParameteri(kind, context.TEXTURE_MIN_FILTER, reduced)
  context.texParameteri(kind, context.TEXTURE_MAG_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_WRAP_S, wrap)
  context.texParameteri(kind, context.TEXTURE_WRAP_T, wrap)

  function send({ picture, version }: LivePicture): void {
    if (sent === version) {
      return
    }

    const { RGBA8, RGBA: colours, UNSIGNED_BYTE: bytes } = context
    const isSameSize = picture.width === width && picture.height === height

    sent = version
    context.activeTexture(context.TEXTURE0)
    context.bindTexture(kind, texture)
    context.pixelStorei(context.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)

    if (isSameSize) {
      context.texSubImage2D(kind, 0, 0, 0, colours, bytes, picture)
    } else {
      width = picture.width
      height = picture.height
      context.texImage2D(kind, 0, RGBA8, colours, bytes, picture)
    }

    context.pixelStorei(context.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)

    if (mipmaps) {
      context.generateMipmap(kind)
    }
  }

  return { texture, send }
}
