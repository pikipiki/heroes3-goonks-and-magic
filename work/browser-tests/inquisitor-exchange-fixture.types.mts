import type { BrowserContext, Page } from 'playwright-core'
import type { z } from 'zod'
import type { phrases } from './native-journey.mjs'
import type {
  engineBuildSchema,
  exchangeHeroSchema,
  nativeSnapshotSchema,
  stackSchema,
} from './inquisitor-exchange-fixture.mts'

export interface RankCase {
  readonly rank: number
  readonly cap: number
  readonly reduction: number
}

export type EngineBuild = z.infer<typeof engineBuildSchema>
export type NativeSnapshot = z.infer<typeof nativeSnapshotSchema>
export type Stack = z.infer<typeof stackSchema>
export type ExchangeHero = z.infer<typeof exchangeHeroSchema>
export type SnapshotCondition = (snapshot: NativeSnapshot) => boolean

export interface NativeEngine {
  readonly current: () => unknown
  readonly until: (
    accepts: (published: unknown) => boolean,
    message: string,
    timeout?: number,
  ) => Promise<unknown>
}

export interface NativeJourney {
  readonly page: Page
  readonly engine: NativeEngine
  readonly words: typeof phrases.en
}

export interface SavedProfileSession {
  readonly context: BrowserContext
  readonly close: () => Promise<void>
}

export interface RankProof {
  readonly rank: number
  readonly source: ExchangeHero
  readonly target: ExchangeHero
}

export interface RunConfig {
  readonly origin: string
  readonly output: string
  readonly cases: readonly RankCase[]
  readonly engineBuild: EngineBuild
}
