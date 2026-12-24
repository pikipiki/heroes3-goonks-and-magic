import type { CheatState } from './cheat-codes.mjs'

export type MenuPage =
  | 'home'
  | 'hosted-match'
  | 'settings'
  | 'cheats'
  | 'storage'
  | 'storage-help'
  | 'new-game'

export interface MenuState extends CheatState {
  readonly mode?: string
  readonly day?: number
  readonly autosaveAllowed?: boolean
  readonly heroMoving?: boolean
  readonly onlineGame?: boolean
  readonly turn?: boolean
  readonly audioMuted?: boolean
  readonly soundVolume?: number
  readonly musicVolume?: number
  readonly mapSettings?: unknown
}

export interface MenuSound {
  muted: boolean
  pending: boolean | null
  ready: boolean
  phase: string
}

export const hostedTitle = 'Multijoueur sur serveur dédié'

export const pageTitles: Readonly<Record<MenuPage, string>> = {
  home: 'Heroes Goonk',
  'hosted-match': hostedTitle,
  settings: 'Settings',
  cheats: 'Cheat codes',
  storage: 'Game storage',
  'storage-help': 'Storage help',
  'new-game': 'New game',
}

export const blocksStorage = ({ mode }: MenuState) =>
  mode === 'battle' || mode === 'dialog'

export function sendMenuCommand(action: number, value = 0, preview = 0) {
  window.Module?._vcmiMobileCommand?.(action, value, preview, 0, 0, 0)
}
