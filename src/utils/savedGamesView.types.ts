import type { SavedGame } from '../browser/engine/saved-games-schema.mjs'

export type SavesProgress =
  'loading' | 'selecting' | 'empty' | 'deleting' | 'ready'

export interface SavedGamesView {
  readonly saves: readonly SavedGame[]
  readonly selectedIndex: number | undefined
  readonly selectedName: string
  readonly shownName: string
  readonly progress: SavesProgress
  readonly busy: boolean
  readonly locked: boolean
  readonly autosaveSelected: boolean
}
