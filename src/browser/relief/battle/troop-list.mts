import { NUMBERS_PER_TROOP } from './battle-troops.mjs'
import type { TroopList } from './battle-drawing.types.mjs'

const FOUR = 4
const BYTES = 4
const CORNERS = 4
const PLACE_COUNT = 3
const SQUARE = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])

export function createTroopList(context: WebGL2RenderingContext): TroopList {
  const list = context.createVertexArray()
  const corners = context.createBuffer()
  const troops = context.createBuffer()
  const { ARRAY_BUFFER: kind, FLOAT: float } = context
  const stride = NUMBERS_PER_TROOP * BYTES
  let count = 0

  context.bindVertexArray(list)
  context.bindBuffer(kind, corners)
  context.bufferData(kind, SQUARE, context.STATIC_DRAW)
  context.enableVertexAttribArray(0)
  context.vertexAttribPointer(0, 2, float, false, 0, 0)
  context.bindBuffer(kind, troops)

  for (let index = 0; index < PLACE_COUNT; index += 1) {
    const place = index + 1

    context.enableVertexAttribArray(place)
    context.vertexAttribDivisor(place, 1)
    context.vertexAttribPointer(
      place,
      FOUR,
      float,
      false,
      stride,
      index * FOUR * BYTES,
    )
  }

  function fill(numbers: Float32Array): void {
    count = numbers.length / NUMBERS_PER_TROOP
    context.bindBuffer(kind, troops)
    context.bufferData(kind, numbers, context.DYNAMIC_DRAW)
  }

  function draw(): void {
    context.bindVertexArray(list)
    context.drawArraysInstanced(context.TRIANGLE_STRIP, 0, CORNERS, count)
  }

  return { fill, draw }
}
