import { required } from '../../required-value.mjs'
import { LAND_MATERIALS } from './land-pack.mjs'
import { drawMaterial } from './material-pictures.mjs'
import { MATERIAL_SIZE } from './paper.mjs'

const LEVELS = 9
const CHANNELS = 4
const SOLID = 200
const CLEAR = 40
const CLEAR_LEVEL = 0.8

function fillClearPixels({ data: pixels }: ImageData): Uint8Array {
  let total = 0
  let count = 0

  for (let start = 0; start < pixels.length; start += CHANNELS) {
    const [level = 0, , , opacity = 0] = pixels.subarray(
      start,
      start + CHANNELS,
    )

    if (opacity > SOLID) {
      total += level
      count += 1
    }
  }

  const edge = (total / Math.max(1, count)) * CLEAR_LEVEL

  for (let start = 0; start < pixels.length; start += CHANNELS) {
    const opacity = required(pixels[start + CHANNELS - 1], 'opacity')

    if (opacity < CLEAR) {
      pixels.fill(edge, start, start + CHANNELS - 1)
    }
  }

  return new Uint8Array(pixels.buffer)
}

export function createMaterialTexture(
  context: WebGL2RenderingContext,
): WebGLTexture {
  const { TEXTURE_2D_ARRAY: kind, RGBA, RGBA8, UNSIGNED_BYTE } = context
  const texture = context.createTexture()
  const canvas = document.createElement('canvas')

  canvas.width = MATERIAL_SIZE
  canvas.height = MATERIAL_SIZE
  const paper = canvas.getContext('2d', { willReadFrequently: true })

  if (!paper) {
    throw new Error('The browser refused a drawing canvas')
  }

  context.activeTexture(context.TEXTURE0)
  context.bindTexture(kind, texture)
  context.texStorage3D(
    kind,
    LEVELS,
    RGBA8,
    MATERIAL_SIZE,
    MATERIAL_SIZE,
    LAND_MATERIALS.length,
  )

  for (const [layer, material] of LAND_MATERIALS.entries()) {
    drawMaterial(paper, material)
    const picture = paper.getImageData(0, 0, MATERIAL_SIZE, MATERIAL_SIZE)

    context.texSubImage3D(
      kind,
      0,
      0,
      0,
      layer,
      MATERIAL_SIZE,
      MATERIAL_SIZE,
      1,
      RGBA,
      UNSIGNED_BYTE,
      fillClearPixels(picture),
    )
  }

  context.generateMipmap(kind)
  context.texParameteri(
    kind,
    context.TEXTURE_MIN_FILTER,
    context.LINEAR_MIPMAP_LINEAR,
  )
  context.texParameteri(kind, context.TEXTURE_MAG_FILTER, context.LINEAR)
  canvas.width = 0

  return texture
}
