import type { GameMenuState } from './engine/game-menu-schema.mjs'
import type {
  MenuNews,
  MenuProgress,
  MenuStatus,
} from './game-menu-state.types.mjs'

export const CLOSED_MENU: MenuProgress = {
  open: false,
  page: 'home',
  returnedFrom: null,
  game: {},
  status: null,
  autosave: null,
  saving: false,
  saveRequested: false,
  leaving: false,
  storage: { phase: 'measuring' },
}

const STORAGE_BLOCKING_MODES: readonly unknown[] = ['battle', 'dialog']

export function newsOf(news: MenuNews): MenuStatus {
  return { news, detail: '' }
}

export function blocksStorage({ mode }: GameMenuState): boolean {
  return STORAGE_BLOCKING_MODES.includes(mode)
}
