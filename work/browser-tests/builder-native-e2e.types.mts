import type { PublishedState } from './native-published-state.mjs'
import type { Page } from 'playwright-core'

export interface WalkOffset {
  readonly right: number
  readonly down: number
}

interface Offer {
  readonly name: string
  readonly gold: number
  readonly salvage: readonly number[]
}

export interface BuilderState {
  readonly mode?: string
  readonly hasPath?: boolean
  readonly turn?: boolean
  readonly resources: readonly number[]
  readonly caveBuilder?: {
    readonly available: boolean
    readonly remaining: number
    readonly buildings: readonly Offer[]
  }
}

export interface BuilderGame {
  readonly page: Page
  state(): PublishedState & BuilderState
  reach(
    label: string,
    accepted: (state: BuilderState) => boolean | undefined,
  ): Promise<BuilderState>
  finish(): void
  close(): Promise<void>
}
