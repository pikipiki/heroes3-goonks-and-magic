import type { StateSource } from './engine/state-store.types.mjs'

export type LoadedPictures = ReadonlyMap<string, boolean>

export interface PictureLibrary {
  readonly pictures: StateSource<LoadedPictures>
  readonly load: (paths: readonly string[]) => Promise<void>
  readonly warm: (paths: readonly string[]) => void
}
