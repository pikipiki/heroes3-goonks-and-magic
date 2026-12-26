import type { Choice } from './cave-builder-page.types.mjs'
import type {
  BuilderData,
  NativeBuilding,
} from './engine/cave-builder-schema.mjs'

export interface BuilderContext {
  readonly snapshot: BuilderData
  readonly revision: string
  readonly extensions: readonly NativeBuilding[]
  readonly resourceNames: readonly string[]
}

export type BuilderOfferMessageKey =
  | 'caveBuilder.armySpace'
  | 'caveBuilder.conditions'
  | 'caveBuilder.demolish'
  | 'caveBuilder.demolitionCost'
  | 'caveBuilder.evacuate'
  | 'caveBuilder.extensionLoss'
  | 'caveBuilder.factionCastle'
  | 'caveBuilder.factionConflux'
  | 'caveBuilder.factionDungeon'
  | 'caveBuilder.factionFortress'
  | 'caveBuilder.factionGoonks'
  | 'caveBuilder.factionInferno'
  | 'caveBuilder.factionNecropolis'
  | 'caveBuilder.factionRampart'
  | 'caveBuilder.factionStronghold'
  | 'caveBuilder.factionTower'
  | 'caveBuilder.fight'
  | 'caveBuilder.free'
  | 'caveBuilder.ghostCount'
  | 'caveBuilder.ghostRecruitMany'
  | 'caveBuilder.ghostRecruitOne'
  | 'caveBuilder.grail'
  | 'caveBuilder.movementCost'
  | 'caveBuilder.occupants'
  | 'caveBuilder.rebuildCost'
  | 'caveBuilder.rebuildReady'
  | 'caveBuilder.rebuildWaiting'
  | 'caveBuilder.remaining'
  | 'caveBuilder.resourceAmount'
  | 'caveBuilder.resourceFallback'
  | 'caveBuilder.salvage'
  | 'caveBuilder.salvageNone'

export type BuilderOfferText =
  | string
  | {
      readonly key: BuilderOfferMessageKey
      readonly values?: Readonly<Record<string, BuilderOfferValue>>
    }

export type BuilderOfferValue =
  BuilderOfferText | number | { readonly parts: readonly BuilderOfferText[] }

export interface BuilderOfferLine {
  readonly text: BuilderOfferText
  readonly warning?: boolean
}

export interface BuilderOfferAction {
  readonly choice: Choice
  readonly enabled: boolean
  readonly label: BuilderOfferText
}

export interface BuilderOfferCard {
  readonly name: string
  readonly lines: readonly BuilderOfferLine[]
  readonly actions: readonly BuilderOfferAction[]
}

export interface CaveBuilderOffersView {
  readonly intro: readonly BuilderOfferLine[]
  readonly buildings: readonly BuilderOfferCard[]
  readonly actions: readonly BuilderOfferAction[]
}
