import type { Choice } from './cave-builder-page.types.mjs'

export type IntactOfferMessageKey =
  | 'caveBuilder.conditions'
  | 'caveBuilder.demolish'
  | 'caveBuilder.demolitionCost'
  | 'caveBuilder.evacuate'
  | 'caveBuilder.extensionLoss'
  | 'caveBuilder.fight'
  | 'caveBuilder.grail'
  | 'caveBuilder.movementCost'
  | 'caveBuilder.occupants'
  | 'caveBuilder.remaining'
  | 'caveBuilder.salvage'
  | 'caveBuilder.salvageNone'

export type IntactOfferText =
  | string
  | {
      readonly key: IntactOfferMessageKey
      readonly values?: Readonly<Record<string, string | number>>
    }

export interface IntactOfferLine {
  readonly text: IntactOfferText
  readonly warning?: boolean
}

export interface IntactOfferAction {
  readonly choice: Choice
  readonly enabled: boolean
  readonly label: IntactOfferText
}

export interface IntactOfferCard {
  readonly name: string
  readonly lines: readonly IntactOfferLine[]
  readonly actions: readonly IntactOfferAction[]
}

export interface IntactOffersView {
  readonly intro: readonly IntactOfferLine[]
  readonly buildings: readonly IntactOfferCard[]
}
