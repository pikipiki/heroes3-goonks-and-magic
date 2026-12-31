import { BYTES_PER_POINT, POINT_PARTS } from './land-pack.mjs'
import type { LandDrawing } from './land-graphics.types.mjs'
import type { LandMesh } from './nature.types.mjs'

const NUMBERS = { place: 3, facing: 3, picture: 2, tint: 4, material: 3 }
const PLACES = { place: 0, facing: 1, picture: 2, tint: 3, material: 4 }
const FIRST_STAND = 5
const STAND_PARTS = [0, 1]
const NUMBERS_PER_PART = 4
const BYTES_PER_PART = 16
const BYTES_PER_STAND = 32

function describeStands(
  context: WebGL2RenderingContext,
  standList: WebGLBuffer | null,
  stands: Float32Array,
): void {
  const { ARRAY_BUFFER, STATIC_DRAW, FLOAT } = context

  context.bindBuffer(ARRAY_BUFFER, standList)
  context.bufferData(ARRAY_BUFFER, stands, STATIC_DRAW)

  for (const part of STAND_PARTS) {
    const place = FIRST_STAND + part

    context.enableVertexAttribArray(place)
    context.vertexAttribDivisor(place, 1)
    context.vertexAttribPointer(
      place,
      NUMBERS_PER_PART,
      FLOAT,
      false,
      BYTES_PER_STAND,
      part * BYTES_PER_PART,
    )
  }
}

export function createLandDrawing(
  context: WebGL2RenderingContext,
  { points, triangles }: LandMesh,
  stands?: Float32Array,
): LandDrawing {
  const { FLOAT, BYTE, UNSIGNED_BYTE, UNSIGNED_INT, TRIANGLES } = context
  const { ARRAY_BUFFER, ELEMENT_ARRAY_BUFFER, STATIC_DRAW } = context
  const list = context.createVertexArray()
  const pointList = context.createBuffer()
  const triangleList = context.createBuffer()
  const standList = stands ? context.createBuffer() : null
  const standCount = stands ? stands.byteLength / BYTES_PER_STAND : 0

  function describe(
    name: keyof typeof PLACES,
    kind: GLenum,
    isShare: boolean,
    start: number,
  ): void {
    const place = PLACES[name]

    context.enableVertexAttribArray(place)
    context.vertexAttribPointer(
      place,
      NUMBERS[name],
      kind,
      isShare,
      BYTES_PER_POINT,
      start,
    )
  }

  function draw(): void {
    const { length: count } = triangles

    context.bindVertexArray(list)

    if (stands) {
      context.drawElementsInstanced(
        TRIANGLES,
        count,
        UNSIGNED_INT,
        0,
        standCount,
      )
    } else {
      context.drawElements(TRIANGLES, count, UNSIGNED_INT, 0)
    }

    context.bindVertexArray(null)
  }

  function remove(): void {
    context.deleteVertexArray(list)
    context.deleteBuffer(pointList)
    context.deleteBuffer(triangleList)
    context.deleteBuffer(standList)
  }

  context.bindVertexArray(list)
  context.bindBuffer(ARRAY_BUFFER, pointList)
  context.bufferData(ARRAY_BUFFER, points, STATIC_DRAW)
  context.bindBuffer(ELEMENT_ARRAY_BUFFER, triangleList)
  context.bufferData(ELEMENT_ARRAY_BUFFER, triangles, STATIC_DRAW)
  describe('place', FLOAT, false, 0)
  describe('facing', BYTE, true, POINT_PARTS.facing)
  describe('picture', FLOAT, false, POINT_PARTS.picture)
  describe('tint', UNSIGNED_BYTE, true, POINT_PARTS.tint)
  describe('material', UNSIGNED_BYTE, false, POINT_PARTS.material)

  if (stands) {
    describeStands(context, standList, stands)
  }

  context.bindVertexArray(null)

  return { draw, remove }
}
