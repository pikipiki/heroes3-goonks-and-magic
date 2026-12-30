import type { DayLight, Lamp, Vector } from '../contracts/relief.types.mjs'
import type { CameraFrame } from '../contracts/relief.types.mjs'

export const LAMP_LIMIT = 6

const NUMBERS_PER_ROW = 4
const FIXED_ROWS = 10
const LAST = 3

export interface SceneNumbers {
  readonly camera: CameraFrame
  readonly light: DayLight
  readonly lamps: readonly Lamp[]
  readonly time: number
  readonly isHigh: boolean
}

export function packScene({
  camera,
  light,
  lamps,
  time,
  isHigh,
}: SceneNumbers): Float32Array {
  const rows = FIXED_ROWS + LAMP_LIMIT * 2
  const numbers = new Float32Array(rows * NUMBERS_PER_ROW)
  const { lens, shift } = camera
  const fixed: readonly (readonly [Vector, number])[] = [
    [camera.place, time],
    [camera.right, light.night],
    [camera.upward, isHigh ? 1 : 0],
    [camera.forward, 0],
    [[lens.x, lens.y, shift.x], shift.y],
    [light.towardsSun, 0],
    [light.sunColour, 0],
    [light.shadeColour, 0],
    [light.skyColour, 0],
    [light.hazeColour, 0],
  ]

  function writeRow(row: number, values: Vector, last: number): void {
    numbers.set(values, row * NUMBERS_PER_ROW)
    numbers[row * NUMBERS_PER_ROW + LAST] = last
  }

  for (const [row, [values, last]] of fixed.entries()) {
    writeRow(row, values, last)
  }

  for (const [index, lamp] of lamps.slice(0, LAMP_LIMIT).entries()) {
    writeRow(FIXED_ROWS + index, lamp.place, lamp.reach)
    writeRow(FIXED_ROWS + LAMP_LIMIT + index, lamp.colour, 0)
  }

  return numbers
}

export function createSceneSender(
  context: WebGL2RenderingContext,
): (scene: SceneNumbers) => void {
  const sceneNumbers = context.createBuffer()

  return (scene) => {
    const numbers = packScene(scene)

    context.bindBufferBase(context.UNIFORM_BUFFER, 0, sceneNumbers)
    context.bufferData(context.UNIFORM_BUFFER, numbers, context.DYNAMIC_DRAW)
  }
}
