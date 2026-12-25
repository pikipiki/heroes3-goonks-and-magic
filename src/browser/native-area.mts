import { required } from './required-value.mjs'
import type { NativeArea } from './native-area.types.mjs'

const NATIVE_WIDTH = 800
const NATIVE_HEIGHT = 600

export function drawNativeArea(
  canvas: HTMLCanvasElement,
  source: HTMLCanvasElement,
  { x: left, y: upper, w: width, h: height }: NativeArea,
): void {
  if (!width || !height) {
    return
  }

  const across = source.width / NATIVE_WIDTH
  const down = source.height / NATIVE_HEIGHT

  required(canvas.getContext('2d'), 'native picture').drawImage(
    source,
    left * across,
    upper * down,
    width * across,
    height * down,
    0,
    0,
    canvas.width,
    canvas.height,
  )
}
