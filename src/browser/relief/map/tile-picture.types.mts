import type { ScreenPoint } from '../contracts/relief.types.mjs'

export interface TileWindow {
  readonly tiles: Uint8Array
  readonly corner: ScreenPoint
  readonly hasGround: (column: number, line: number) => boolean
}

export interface TilePicture {
  readonly texture: WebGLTexture
  readonly send: (view: TileWindow) => void
}
