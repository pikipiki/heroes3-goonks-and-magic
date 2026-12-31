import { BYTES_PER_POINT, POINT_PARTS } from './land-pack.mjs'
import type { LandDrawing } from './land-graphics.types.mjs'
import type { LandMesh } from './nature.types.mjs'

const NUMBERS = { place: 3, facing: 3, picture: 2, tint: 4, material: 3 }
const PLACES = { place: 0, facing: 1, picture: 2, tint: 3, material: 4 }

export function createLandDrawing(
  context: WebGL2RenderingContext,
  { points, triangles }: LandMesh,
): LandDrawing {
  const { FLOAT, BYTE, UNSIGNED_BYTE, UNSIGNED_INT, TRIANGLES } = context
  const { ARRAY_BUFFER, ELEMENT_ARRAY_BUFFER, STATIC_DRAW } = context
  const list = context.createVertexArray()
  const pointList = context.createBuffer()
  const triangleList = context.createBuffer()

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
    context.bindVertexArray(list)
    context.drawElements(TRIANGLES, triangles.length, UNSIGNED_INT, 0)
    context.bindVertexArray(null)
  }

  function remove(): void {
    context.deleteVertexArray(list)
    context.deleteBuffer(pointList)
    context.deleteBuffer(triangleList)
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
  context.bindVertexArray(null)

  return { draw, remove }
}
