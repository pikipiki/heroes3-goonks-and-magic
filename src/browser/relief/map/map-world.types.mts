import type { PixelSize } from '../contracts/graphics.types.mjs'
import type { VolcanoVent } from './volcanoes.types.mjs'
import type { PictureArea, ScreenPoint } from '../contracts/relief.types.mjs'

export interface MapThing {
  readonly name: number
  readonly sprite: number
  readonly left: number
  readonly upper: number
  readonly opacity: number
  readonly kind: number
}

export interface MapSprite extends PixelSize {
  readonly name: number
  readonly pixels: Uint8Array
}

export interface MapChunk {
  readonly column: number
  readonly line: number
  readonly pixels: Uint8Array
}

export interface MapPacket {
  readonly generation: number
  readonly isAdventure: boolean
  readonly level: number
  readonly centre: ScreenPoint
  readonly corner: ScreenPoint
  readonly things: readonly MapThing[]
  readonly sprites: readonly MapSprite[]
  readonly chunks: readonly MapChunk[]
  readonly tiles: Uint8Array
}

export interface PlacedSprite extends MapSprite {
  readonly area: PictureArea
  readonly layer: number
  readonly isLying: boolean
  readonly vent?: VolcanoVent | undefined
}

export interface PlacedThing {
  readonly name: number
  readonly sprite: PlacedSprite
  readonly foot: ScreenPoint
  readonly flat: ScreenPoint
  readonly opacity: number
  readonly kind: number
}

export interface MapThings {
  readonly flat: readonly PlacedThing[]
  readonly standing: readonly PlacedThing[]
}

export interface SpriteAtlas {
  readonly addSprites: (sprites: readonly MapSprite[]) => void
  readonly spriteOf: (name: number) => PlacedSprite | undefined
  readonly forget: () => void
  readonly bind: (unit: number) => void
}

export interface GroundChunks {
  readonly texture: WebGLTexture
  readonly addChunks: (level: number, chunks: readonly MapChunk[]) => void
  readonly hasChunk: (level: number, column: number, line: number) => boolean
  readonly forget: () => void
}
