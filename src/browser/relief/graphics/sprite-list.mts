import type { SpriteList } from './sprite-list.types.mjs'

const FOUR = 4
const BYTES = 4
const SQUARE = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])

export function createSpriteList(
  context: WebGL2RenderingContext,
  numbersPerSprite: number,
  shape: Float32Array = SQUARE,
): SpriteList {
  const list = context.createVertexArray()
  const corners = context.createBuffer()
  const sprites = context.createBuffer()
  const { ARRAY_BUFFER: kind, FLOAT: float } = context
  const stride = numbersPerSprite * BYTES
  const placeCount = numbersPerSprite / FOUR
  const cornerCount = shape.length / 2
  let count = 0

  context.bindVertexArray(list)
  context.bindBuffer(kind, corners)
  context.bufferData(kind, shape, context.STATIC_DRAW)
  context.enableVertexAttribArray(0)
  context.vertexAttribPointer(0, 2, float, false, 0, 0)
  context.bindBuffer(kind, sprites)

  for (let index = 0; index < placeCount; index += 1) {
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
    count = numbers.length / numbersPerSprite
    context.bindBuffer(kind, sprites)
    context.bufferData(kind, numbers, context.DYNAMIC_DRAW)
  }

  function draw(): void {
    if (count === 0) {
      return
    }

    context.bindVertexArray(list)
    context.drawArraysInstanced(context.TRIANGLE_STRIP, 0, cornerCount, count)
  }

  return { fill, draw }
}
