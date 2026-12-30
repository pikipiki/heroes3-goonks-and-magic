import type { PixelSize } from '../contracts/graphics.types.mjs'

export type OpenPen = (size: PixelSize) => OffscreenPen

export type OffscreenPen = Pick<
  CanvasRenderingContext2D,
  | 'canvas'
  | 'clearRect'
  | 'createLinearGradient'
  | 'drawImage'
  | 'fill'
  | 'fillStyle'
  | 'getImageData'
  | 'restore'
  | 'save'
  | 'setTransform'
>
