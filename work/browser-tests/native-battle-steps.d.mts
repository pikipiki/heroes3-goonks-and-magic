import type { Locator, Page } from 'playwright-core'
import type {
  SharedBattleGame,
  SharedBattleState,
  BattleTurn,
} from './shared-battle-native-e2e.types.mjs'

export function actionsOf(page: Page): Locator

export function action(page: Page, name: string | RegExp): Locator

export function chooseMore(page: Page, name: string | RegExp): Promise<void>

export function startAdventure(game: {
  readonly page: Page
  reach(
    label: string,
    accepted: (state: {
      readonly mode?: string
      readonly turn?: boolean
    }) => boolean | undefined,
  ): Promise<unknown>
}): Promise<void>

export function myTurn(
  game: SharedBattleGame,
  accepted?: (state: BattleTurn) => boolean | undefined,
): Promise<BattleTurn>

export function reachPlacement(
  game: SharedBattleGame,
): Promise<SharedBattleState>

export function reachFight(game: SharedBattleGame): Promise<BattleTurn>

export function endTurn(
  game: SharedBattleGame,
  act: () => Promise<void>,
): Promise<BattleTurn>

export const castle: {
  readonly subtype: string
  readonly template: { readonly animation: string }
  readonly options: {
    readonly name: string
    readonly buildings: { readonly allOf: readonly string[] }
  }
}

export function hero(army: readonly (readonly [string, number])[]): {
  readonly x: number
  readonly y: number
  readonly options: {
    readonly type: string
    readonly army: readonly { readonly type: string; readonly amount: number }[]
  }
}

export function guard(amount: number): {
  readonly x: number
  readonly y: number
  readonly options: { readonly amount: number }
}

export function meetGuard(game: SharedBattleGame): Promise<void>
