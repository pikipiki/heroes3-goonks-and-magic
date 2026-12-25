import {
  array,
  boolean,
  exactOptional,
  nullable,
  number,
  object,
  string,
  unknown,
} from './schema.mjs'
import type { infer as Infer } from './schema.mjs'

const amounts = array(number())

const buildingSchema = object({
  building: number(),
  name: exactOptional(string()),
  gold: exactOptional(number()),
  minimumExperience: exactOptional(number()),
  minimumArmyHealth: exactOptional(number()),
  salvage: exactOptional(nullable(amounts)),
  ruinExtensionLosses: exactOptional(
    nullable(array(object({ name: string() }))),
  ),
  ruinStockLosses: exactOptional(
    nullable(array(object({ count: number(), tier: number() }))),
  ),
  reason: exactOptional(string()),
  occupants: exactOptional(number()),
  evacuationGold: exactOptional(number()),
  enabled: exactOptional(boolean()),
  fightEnabled: exactOptional(boolean()),
  recoverGrailAvailable: exactOptional(boolean()),
  recoverGrailGold: exactOptional(number()),
})

const ghostOfferSchema = object({
  count: number(),
  enabled: exactOptional(boolean()),
  cost: exactOptional(nullable(amounts)),
})

const builderSchema = object({
  available: exactOptional(boolean()),
  canAct: exactOptional(boolean()),
  hero: exactOptional(number()),
  town: exactOptional(number()),
  remaining: exactOptional(number()),
  movementCost: exactOptional(number()),
  ruined: exactOptional(boolean()),
  buildings: exactOptional(nullable(array(buildingSchema))),
  rebuildReady: exactOptional(boolean()),
  rebuildReason: exactOptional(string()),
  rebuildReadyDay: exactOptional(number()),
  rebuildGold: exactOptional(number()),
  rebuildMinimumExperience: exactOptional(number()),
  rebuildMinimumArmyHealth: exactOptional(number()),
  rebuildFactions: exactOptional(unknown()),
  goonkFaction: exactOptional(number()),
  ghosts: exactOptional(number()),
  ghostArmySpace: exactOptional(boolean()),
  ghostRecruitment: exactOptional(nullable(array(ghostOfferSchema))),
})

const townBuildingSchema = object({
  id: number(),
  name: exactOptional(string()),
  built: exactOptional(boolean()),
})

export const builderTownSchema = object({
  caveBuilder: exactOptional(nullable(builderSchema)),
  buildings: exactOptional(nullable(array(townBuildingSchema))),
  resourceTypes: exactOptional(nullable(array(object({ name: string() })))),
})

export type BuilderBuilding = Infer<typeof buildingSchema>
export type BuilderData = Infer<typeof builderSchema>
export type GhostOffer = Infer<typeof ghostOfferSchema>
export type NativeBuilding = Infer<typeof townBuildingSchema>
export type BuilderTown = Infer<typeof builderTownSchema>
