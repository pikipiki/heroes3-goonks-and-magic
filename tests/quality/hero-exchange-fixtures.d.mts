import type { Mock } from 'vitest'

import type {
  ExchangeItem,
  NativeExchangeHero,
} from '../../src/browser/exchange-data.mts'
import type {
  ExchangeState,
  NativeExchange,
} from '../../src/browser/exchange-state.mts'
import type { createHeroExchange } from '../../src/browser/hero-exchange.mts'
import type { pikeman } from './creature-presentation-fixtures.mjs'

type Mutable<Value> = { -readonly [Key in keyof Value]: Value[Key] }

type FixtureHero = Mutable<Omit<NativeExchangeHero, 'army' | 'slots'>> & {
  army: {
    needsLastStack?: boolean
    slots: Mutable<Omit<ExchangeItem, 'slot'>>[]
  }
  slots: Mutable<ExchangeItem>[]
}

type ExchangeFlags = Mutable<Omit<NativeExchange, 'heroes'>>
type FixturePair = [FixtureHero, FixtureHero]

interface FixtureExchangeState<Heroes extends readonly NativeExchangeHero[]> {
  mode: string
  turn: boolean
  heroExchange: ExchangeFlags & { heroes: Heroes }
}

type ExchangeController = ReturnType<typeof createHeroExchange>
type ExchangePortrait = Parameters<typeof createHeroExchange>[0]['portrait']

interface MountedExchange {
  root: HTMLElement
  panel: HTMLElement | null
  exchange: ExchangeController
  command: Mock<(action: number, ...values: number[]) => void>
  refresh: Mock<() => void>
  select(name: string): Element | null
  click(name: string): void
  slot(side: number, index: number): HTMLButtonElement | null
}

export function pikemen(count: number): typeof pikeman

export function emptyStack(): Pick<typeof pikeman, 'id' | 'name' | 'count'>

export function heroExchangeState(
  options?: ExchangeFlags & { heroes?: never },
): FixtureExchangeState<FixturePair>

export function heroExchangeState<Heroes extends readonly NativeExchangeHero[]>(
  options: ExchangeFlags & { heroes: Heroes },
): FixtureExchangeState<Heroes>

export function mountExchange(
  state: ExchangeState,
  language?: string,
  portrait?: ExchangePortrait,
): MountedExchange

export function guardedGarrisonExchange(): FixtureExchangeState<FixturePair>
