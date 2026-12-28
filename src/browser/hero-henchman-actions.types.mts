import type { HeroSession } from './hero-sheet-data.mjs'

export type HeroHenchmanAction =
  | {
      readonly kind: 'choose'
      readonly slot: number
      readonly creature: number
    }
  | { readonly kind: 'style'; readonly slot: number }
  | {
      readonly kind:
        | 'dismiss'
        | 'resurrect'
        | 'equipBanner'
        | 'returnBanner'
        | 'giveHeldBanner'
    }

export interface HeroHenchmanActionOptions {
  readonly session: HeroSession
  readonly command: (action: number, ...values: number[]) => void
  readonly render: () => void
}

export interface HeroHenchmanOrder {
  readonly action: number
  readonly slot: number
  readonly creature: number
}
