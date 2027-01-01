import type { Vector } from '../../contracts/relief.types.mjs'

export type ArtStance = 'upright' | 'ground' | 'flat'

export interface ArtManner {
  readonly stance: ArtStance
  readonly scale: number
  readonly glow: number
  readonly thick: number
}

export interface SpellArt extends ArtManner {
  readonly file: string
}

export interface StagedArt {
  readonly drawing: SpellArt
  readonly places: readonly Vector[]
  readonly age: number
}

export interface GameFiles {
  readonly open: (path: string, mode: string) => object
  readonly read: (
    stream: object,
    bytes: Uint8Array,
    offset: number,
    length: number,
    position: number,
  ) => number
  readonly close: (stream: object) => void
}

export interface ArchiveEntry {
  readonly offset: number
  readonly size: number
  readonly packed: number
}

export interface GameArchive {
  readonly find: (name: string) => Uint8Array | undefined
}

export interface ArtFrame {
  readonly left: number
  readonly top: number
  readonly width: number
  readonly height: number
  readonly pixels: Uint8Array
}

export interface ArtStrip {
  readonly width: number
  readonly height: number
  readonly palette: Uint8Array
  readonly starts: readonly number[]
  readonly bytes: Uint8Array
}

export interface PixelGrid {
  readonly width: number
  readonly height: number
  readonly pixels: Uint8Array
}

export interface ArtCell {
  readonly width: number
  readonly height: number
  readonly bytes: Uint8Array
}

export interface ArtSheet {
  readonly texture: WebGLTexture
  readonly columns: number
  readonly rows: number
  readonly count: number
  readonly detail: number
  readonly width: number
  readonly height: number
  readonly advance: () => void
  readonly painted: () => number
}

export type FindSheet = (name: string) => ArtSheet | undefined

export interface ArtFrames {
  readonly current: number
  readonly next: number
  readonly blend: number
  readonly shown: number
}

export type DrawArts = (arts: readonly StagedArt[]) => void
