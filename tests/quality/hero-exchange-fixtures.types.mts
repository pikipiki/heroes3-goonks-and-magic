import type { Mock } from 'vitest'

import type {
  ExchangeItem,
  NativeExchangeHero,
} from '../../src/browser/exchange-data.mts'
import type { NativeExchange } from '../../src/browser/exchange-state.mts'
import type { createHeroExchange } from '../../src/browser/hero-exchange.mts'

type Mutable<Value> = { -readonly [Key in keyof Value]: Value[Key] }

type FixtureHero = Mutable<Omit<NativeExchangeHero, 'army' | 'slots'>> & {
  army: {
    needsLastStack?: boolean
    slots: (Mutable<Omit<ExchangeItem, 'slot'>> & { experienceRank?: number })[]
  }
  slots: Mutable<ExchangeItem>[]
}

export type ExchangeFlags = Mutable<Omit<NativeExchange, 'heroes'>>
export type FixturePair = [FixtureHero, FixtureHero]

export interface FixtureExchangeState<
  Heroes extends readonly NativeExchangeHero[],
> {
  mode: string
  turn: boolean
  heroExchange: ExchangeFlags & { heroes: Heroes }
}

export type ExchangeController = ReturnType<typeof createHeroExchange>
export type ExchangePortrait = Parameters<
  typeof createHeroExchange
>[0]['portrait']

export interface MountedExchange {
  root: HTMLElement
  panel: HTMLElement | null
  exchange: ExchangeController
  command: Mock<(action: number, ...values: number[]) => void>
  refresh: Mock<() => void>
  select<Selected extends Element = Element>(name: string): Selected | null
  click(name: string): void
  slot(side: number, index: number): HTMLButtonElement | null
}
