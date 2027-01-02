import type { Locator } from 'playwright-core'
import type {
  QuickGame,
  QuickSession,
  QuickState,
} from './quick-battle-steps.types.mts'

export function fightQuickly(game: QuickGame): Promise<void>
export function startLocalGame(game: QuickGame): Promise<void>
export function result(game: QuickGame): Locator
export function openQuickBattles(kind: string): Promise<QuickSession>
export function isResult(state: QuickState): boolean
export function onMap(state: QuickState): boolean | undefined
