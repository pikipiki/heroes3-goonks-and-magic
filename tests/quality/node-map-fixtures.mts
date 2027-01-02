import { BANNER_PROOF, BANNER_REFERENCE } from './node-town-banner-fixtures.mts'
import { DWELLING_FIXTURES } from './node-dwelling-fixtures.mts'
import { MITHRIL_REWARDS } from './node-mithril-reward-fixtures.mts'
import { MITHRIL_FIXTURES } from './node-mithril-fixtures.mts'
import { LEVEL_ARTIFACT_FIXTURES } from './node-level-artifact-fixtures.mts'
import { MAP_RULE_FIXTURES } from './node-map-rule-fixtures.mts'
import { MAP_SCENARIOS } from './node-map-scenario-fixtures.mts'
import { z } from 'zod'

const BUILD = z.looseObject({ exitCode: z.number() })
const FRAGMENT = z.object({ text: z.string(), sha256: z.string() })
const REPORT = z.looseObject({
  passed: z.boolean(),
  errors: z.array(z.unknown()),
  engineSha256: z.string(),
})
const REJECTION = z.object({
  futureVersion: z.number(),
  readerVersion: z.number(),
  rejectedBeforeScriptExecution: z.boolean(),
})
const MAP_PROOF = z.looseObject({
  sourceBindings: z.record(z.string(), z.string()),
  engineSha256: z.string(),
  oldReaderControl: z.object({
    scenarios: z.tuple([REJECTION]).rest(z.unknown()),
  }),
})
const STOCK = z.record(z.string(), z.number())
const DWELLING = z.looseObject({
  configured: z.boolean(),
  choice: z.number(),
  neutralTown: z.boolean(),
  active: z.boolean(),
  first: STOCK,
  restored: STOCK,
  dayTwo: STOCK,
  oneCreatureRecruitedBySlider: z.boolean(),
  exclusions: z.tuple([
    z.string(),
    z.string(),
    z.string(),
    z.string(),
    z.string(),
    z.string(),
  ]),
  nativeSaveVersion: z.number(),
  viewport: z.object({ width: z.number() }),
  input: z.string(),
})
const DWELLINGS = REPORT.extend({
  programFileSha256: z.string(),
  scenarios: z.tuple([DWELLING]).rest(DWELLING),
})
const PREVIOUS = z.object({
  legacySixteenChoiceSave: z.boolean(),
  active: z.boolean(),
})
const EXTRA_DWELLINGS = MAP_PROOF.extend({
  upstreamReference: z.object({ fragments: z.array(FRAGMENT) }),
  nativeBuild: BUILD.extend({ warMachinesAdmitted: z.boolean() }),
  linuxSanitizers: BUILD,
  serialization: z.object({
    catalogueCounts: z.array(z.number()),
    previousSaveVersion: z.number(),
    newSaveVersion: z.number(),
  }),
  reports: z
    .object({
      touchPortrait: DWELLINGS,
      desktopMouse: DWELLINGS,
      touchLandscape: DWELLINGS,
    })
    .catchall(DWELLINGS),
  legacySave: z.object({
    scenarios: z.tuple([PREVIOUS]).rest(z.unknown()),
    passed: z.boolean(),
    errors: z.array(z.unknown()),
  }),
  negativeTimingControl: z.object({
    initialStock: z.number(),
    expectedStock: z.number(),
  }),
  nativeRegressions: z.record(z.string(), REPORT),
})

const SCREEN = z.looseObject({
  viewport: z.object({ width: z.number() }),
  input: z.string(),
})
const FORTS = z.object({ ranks: z.array(z.number()) })
const FORT_CASE = SCREEN.extend({
  active: z.boolean(),
  preserve: z.boolean(),
  firstStock: z.number(),
  saveVersion: z.number(),
  ready: FORTS.extend({ types: z.array(z.number()) }),
  rebuilt: FORTS,
  restored: FORTS,
})
const FORT_RUN = REPORT.extend({
  scenarios: z.tuple([FORT_CASE]).rest(FORT_CASE),
})
const FORT_GEOMETRY = z.object({
  w: z.number(),
  h: z.number(),
  radius: z.string(),
})
const FORT_LEGACY = z.object({
  noRetroactiveFortRemoval: z.boolean(),
  continuedNextDay: z.boolean(),
  inputVersion: z.number(),
  saveVersion: z.number(),
})
const FORT_PROOF = MAP_PROOF.extend({
  nativeBuild: BUILD,
  upstreamReference: z.object({ sourceFragments: z.array(FRAGMENT) }),
  linuxSanitizers: BUILD,
  sourceAudit: z.object({
    trackedFilesChecked: z.number(),
    mismatches: z.array(z.unknown()),
  }),
  serialization: z.object({ saveVersion: z.number(), choiceCount: z.number() }),
  programFileSha256: z.string(),
  reports: z
    .object({
      touchPortrait: FORT_RUN,
      touchLandscape: FORT_RUN,
      desktopMouse: FORT_RUN,
    })
    .catchall(FORT_RUN),
  legacyConsumer: z.object({
    scenarios: z.tuple([FORT_LEGACY]).rest(FORT_LEGACY),
  }),
  nativeRegressions: z.record(z.string(), REPORT),
  ui: z.record(
    z.string(),
    z.object({
      passed: z.boolean(),
      cases: z.array(z.object({ geometry: FORT_GEOMETRY })),
    }),
  ),
  archive: z.object({
    runtimeFiles: z.array(z.object({ identical: z.boolean() })),
  }),
})

const GOLD_PAYMENT = z.object({ gold: z.number() })
const PAID_OFFER = z.object({
  description: z.string(),
  resources: GOLD_PAYMENT,
  limiter: z.object({ resources: GOLD_PAYMENT }),
})
const PAID_LOCATION = z.object({
  selectMode: z.string(),
  canRefuse: z.boolean(),
  rewards: z.array(PAID_OFFER),
})
const WORKSHOP_BONUS = z.object({
  duration: z.string(),
  type: z.string(),
  val: z.number(),
  subtype: z.string().optional(),
  limiters: z.object({ creature: z.string() }).optional(),
})
const WORKSHOP_OFFER = PAID_OFFER.extend({
  limiter: PAID_OFFER.shape.limiter.extend({
    artifacts: z.array(z.string()).optional(),
  }),
  bonuses: z.tuple([WORKSHOP_BONUS]).rest(WORKSHOP_BONUS),
})
const WORKSHOP = PAID_LOCATION.extend({
  visitMode: z.string(),
  rewards: z
    .tuple([WORKSHOP_OFFER, WORKSHOP_OFFER, WORKSHOP_OFFER])
    .rest(WORKSHOP_OFFER),
})
const CACHE_REWARD = z.object({ removeObject: z.boolean() })
const MANA_REWARD = CACHE_REWARD.extend({
  manaOverflowFactor: z.number(),
  limiter: z.object({ noneOf: z.array(z.unknown()) }),
})
const CACHE_LOCATION = z.object({
  canRefuse: z.boolean(),
  rewards: z
    .tuple([CACHE_REWARD, CACHE_REWARD, MANA_REWARD])
    .rest(CACHE_REWARD),
})
const ADVENTURE_OBJECTS = z.object({
  adventureAcademy: z.object({
    types: z.object({ adventureAcademy: PAID_LOCATION }),
  }),
  adventureWorkshop: z.object({
    types: z.object({ adventureWorkshop: WORKSHOP }),
  }),
  adventureCache: z.object({
    types: z.object({ adventureCache: CACHE_LOCATION }),
  }),
})

const TOWN_BANNERS = MAP_PROOF.extend(BANNER_PROOF)
export type TownBannerProof = z.output<typeof TOWN_BANNERS>

export const MAP_FIXTURES = {
  townBanners: TOWN_BANNERS,
  townBannerReference: BANNER_REFERENCE,
  ...DWELLING_FIXTURES,
  adventureObjects: ADVENTURE_OBJECTS,
  ...MAP_SCENARIOS,
  ...MAP_RULE_FIXTURES,
  ...LEVEL_ARTIFACT_FIXTURES,
  ...MITHRIL_FIXTURES,
  ...MITHRIL_REWARDS,
  fortlessProof: FORT_PROOF,
  extraDwellings: EXTRA_DWELLINGS,
}

export type ExtraDwellingsProof = z.output<typeof EXTRA_DWELLINGS>
export type FortlessProof = z.output<typeof FORT_PROOF>

interface AdventureLocations {
  adventureAcademy: z.output<typeof PAID_LOCATION>
  adventureWorkshop: z.output<typeof WORKSHOP>
  adventureCache: z.output<typeof CACHE_LOCATION>
}

export type AdventureRegistry = {
  [Name in keyof AdventureLocations]: {
    types: { [Kind in Name]: AdventureLocations[Kind] }
  }
}
