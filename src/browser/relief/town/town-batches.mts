import type { TownFrame, TownKind } from '../contracts/town.types.mjs'

const NUMBERS_PER_ITEM = 12
const FOUR = 4
const BYTES = 4
const CORNERS = 4
const FIRST_PLACE = 1
const PLACE_COUNT = 3
const SPARK_NUMBERS = 8
const KIND_NUMBERS: Readonly<Record<TownKind, number>> = {
  building: 0,
  landscape: 1,
  gate: 2,
  guild: 3,
}

export interface TownBatches {
  readonly fill: (frame: TownFrame) => void
  readonly drawItems: (first: number, count: number) => void
  readonly drawSparks: (sparks: Float32Array) => void
}

export function packItems({ scene, states }: TownFrame): Float32Array {
  const numbers = new Float32Array(scene.items.length * NUMBERS_PER_ITEM)

  for (const [index, { place, kind, area, scale }] of scene.items.entries()) {
    const state = states[index]
    const width = area.w * scale
    const height = area.h * scale
    const values = [
      ...place,
      KIND_NUMBERS[kind],
      width,
      height,
      state?.built ?? 1,
      state?.glow ?? 0,
      area.x,
      area.y,
      area.w,
      area.h,
    ]

    numbers.set(values, index * NUMBERS_PER_ITEM)
  }

  return numbers
}

export function createTownBatches(
  context: WebGL2RenderingContext,
): TownBatches {
  const corners = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1])
  const itemList = context.createVertexArray()
  const cornerNumbers = context.createBuffer()
  const itemNumbers = context.createBuffer()
  const sparkList = context.createVertexArray()
  const sparkNumbers = context.createBuffer()
  const { ARRAY_BUFFER: kind, FLOAT: float } = context

  function readItems(first: number): void {
    const stride = NUMBERS_PER_ITEM * BYTES

    context.bindBuffer(kind, itemNumbers)

    for (let index = 0; index < PLACE_COUNT; index += 1) {
      const start = first * stride + index * FOUR * BYTES
      const place = FIRST_PLACE + index

      context.vertexAttribPointer(place, FOUR, float, false, stride, start)
    }
  }

  context.bindVertexArray(itemList)
  context.bindBuffer(kind, cornerNumbers)
  context.bufferData(kind, corners, context.STATIC_DRAW)
  context.enableVertexAttribArray(0)
  context.vertexAttribPointer(0, 2, float, false, 0, 0)

  for (let index = 0; index < PLACE_COUNT; index += 1) {
    context.enableVertexAttribArray(FIRST_PLACE + index)
    context.vertexAttribDivisor(FIRST_PLACE + index, 1)
  }

  context.bindVertexArray(sparkList)
  context.bindBuffer(kind, sparkNumbers)

  for (const index of [0, 1]) {
    const stride = SPARK_NUMBERS * BYTES
    const start = index * FOUR * BYTES

    context.enableVertexAttribArray(index)
    context.vertexAttribPointer(index, FOUR, float, false, stride, start)
  }

  return {
    fill: (frame) => {
      context.bindBuffer(kind, itemNumbers)
      context.bufferData(kind, packItems(frame), context.DYNAMIC_DRAW)
    },
    drawItems: (first, count) => {
      context.bindVertexArray(itemList)
      readItems(first)
      context.drawArraysInstanced(context.TRIANGLE_STRIP, 0, CORNERS, count)
    },
    drawSparks: (sparks) => {
      context.bindVertexArray(sparkList)
      context.bindBuffer(kind, sparkNumbers)
      context.bufferData(kind, sparks, context.DYNAMIC_DRAW)
      context.drawArrays(context.POINTS, 0, sparks.length / SPARK_NUMBERS)
    },
  }
}
