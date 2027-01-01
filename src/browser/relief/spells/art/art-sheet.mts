import { paintCell } from './art-relief.mjs'
import { readFrame } from './art-strip.mjs'
import type { ArtSheet, ArtStrip } from './spell-art.types.mjs'

export const ART_MARGIN = 3
const WIDEST = 2048
const LARGE_DRAWING = 20_000

export function createArtSheet(
  context: WebGL2RenderingContext,
  strip: ArtStrip,
): ArtSheet {
  const across = strip.width + ART_MARGIN * 2
  const tall = strip.height + ART_MARGIN * 2
  const detail = across * tall > LARGE_DRAWING ? 1 : 2
  const width = across * detail
  const height = tall * detail
  const { length: count } = strip.starts
  const columns = Math.max(1, Math.min(count, Math.floor(WIDEST / width)))
  const rows = Math.max(1, Math.ceil(count / columns))
  const texture = context.createTexture()
  const { TEXTURE_2D: kind, LINEAR, CLAMP_TO_EDGE } = context
  let ready = 0

  context.activeTexture(context.TEXTURE0)
  context.bindTexture(kind, texture)
  context.texStorage2D(kind, 1, context.RGBA8, width * columns, height * rows)
  context.texParameteri(kind, context.TEXTURE_MIN_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_MAG_FILTER, LINEAR)
  context.texParameteri(kind, context.TEXTURE_WRAP_S, CLAMP_TO_EDGE)
  context.texParameteri(kind, context.TEXTURE_WRAP_T, CLAMP_TO_EDGE)

  function advance(): void {
    if (ready === count) {
      return
    }

    const cell = paintCell(strip, readFrame(strip, ready), ART_MARGIN, detail)
    const left = (ready % columns) * width
    const upper = Math.floor(ready / columns) * height
    const { RGBA: colours, UNSIGNED_BYTE: bytes } = context

    context.activeTexture(context.TEXTURE0)
    context.bindTexture(kind, texture)
    context.texSubImage2D(
      kind,
      0,
      left,
      upper,
      width,
      height,
      colours,
      bytes,
      cell.bytes,
    )
    ready += 1
  }

  function painted(): number {
    return ready
  }

  return {
    texture,
    columns,
    rows,
    count,
    detail,
    width,
    height,
    advance,
    painted,
  }
}
