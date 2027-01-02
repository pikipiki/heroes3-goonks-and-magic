import { z } from 'zod'
const HASHED = z.object({ text: z.string(), sha256: z.string() })
const BUILD = z.looseObject({ exitCode: z.number() })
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
const BASE = z.looseObject({
  engineSha256: z.string(),
  sourceBindings: z.record(z.string(), z.string()),
  nativeBuild: BUILD,
  linuxSanitizers: BUILD,
  sourceAudit: z.object({
    trackedFilesChecked: z.number(),
    mismatches: z.array(z.unknown()),
  }),
  serialization: z.object({ saveVersion: z.number(), choiceCount: z.number() }),
  nativeRegressions: z.record(z.string(), REPORT),
  oldReaderControl: z.object({
    scenarios: z.tuple([REJECTION]).rest(z.unknown()),
  }),
})
const RUNTIME_FILE = z.object({ identical: z.boolean() })
const ARCHIVE = z.object({ runtimeFiles: z.array(RUNTIME_FILE) })
const SCREEN = z.object({
  viewport: z.object({ width: z.number() }),
  input: z.string(),
})
const COSTS = z.array(z.number().nullable())
const STOCKS = z.array(z.tuple([z.number(), z.number()]))
const STOCK = SCREEN.extend({
  initial: STOCKS,
  restored: STOCKS,
  purchases: z.array(z.object({ cost: z.number() })),
  nativeSaveReload: z.boolean(),
  reversedGlobalDefault: z.boolean(),
})
const DWELLING = STOCK.extend({
  costs: COSTS,
  initialMithril: z.number(),
  restoredMithril: z.number(),
  swordsmanSourceLevelMismatchBlocked: z.boolean(),
  alreadyUpgradedSourceCostDoubled: z.boolean(),
  nativeSaveVersion: z.number(),
})
const FRESH = z.object({
  disabledFreshGame: z.boolean(),
  noSavedActivationLeak: z.boolean(),
})
const DWELLINGS = REPORT.extend({
  scenarios: z.tuple([DWELLING, FRESH]).rest(z.unknown()),
})
const PREVIOUS = z.object({
  costs: COSTS,
  swordsmanIncorrectlyEligible: z.boolean(),
  nativeSaveVersion: z.number(),
})
const LEGACY = z.object({
  legacyEighteenOrNineteenChoiceSave: z.boolean(),
  costs: COSTS,
  restoredMithril: z.number(),
})
const DWELLING_LEVELS = BASE.extend({
  upstreamReference: z.object({
    fragments: z.array(HASHED),
    swordsmanOverride: HASHED,
  }),
  serialization: z.object({
    previousSaveVersion: z.number(),
    newSaveVersion: z.number(),
    choiceCount: z.number(),
  }),
  programFileSha256: z.string(),
  reports: z
    .object({
      touchLandscape: DWELLINGS,
      touchPortrait: DWELLINGS,
      desktopMouse: DWELLINGS,
    })
    .catchall(DWELLINGS),
  oldPublishedControl: z.object({
    scenarios: z.tuple([PREVIOUS]).rest(z.unknown()),
  }),
  legacySave: z.object({ scenarios: z.tuple([LEGACY]).rest(z.unknown()) }),
  oldReaderControl: REJECTION,
})
const CHANGED = STOCK.extend({
  initialCosts: COSTS,
  changedCosts: COSTS,
  remaining: z.number(),
  oldQuoteRejected: z.boolean(),
  signedClamp: z.boolean(),
  wrapBeforeClamp: z.boolean(),
  saveVersion: z.number(),
})
const RESET = z.object({ noCrossGameLevelLeak: z.boolean(), costs: COSTS })
const LEVELS = REPORT.extend({
  scenarios: z.tuple([CHANGED, RESET]).rest(z.unknown()),
})
const CLASSIC = z.object({
  classic: z.boolean(),
  cancelPreservesResources: z.boolean(),
  nativeSaveReload: z.boolean(),
  paidMithril: z.number(),
})
const PRICES = z.object({
  oldPricesPreserved: z.boolean(),
  inputVersion: z.number(),
  saveVersion: z.number(),
  amount: z.number(),
})
const LIVE = BASE.extend({
  upstreamReference: z.object({
    staticOnly: z.boolean(),
    runtimeExecuted: z.boolean(),
    report: z.object({ regions: z.array(z.unknown()) }),
  }),
  programFileSha256: z.string(),
  reports: z
    .object({
      touchLandscape: LEVELS,
      touchPortrait: LEVELS,
      desktopMouse: LEVELS,
    })
    .catchall(LEVELS),
  classic: z.object({ scenarios: z.tuple([CLASSIC]).rest(z.unknown()) }),
  legacyConsumer: z.object({ scenarios: z.tuple([PRICES]).rest(z.unknown()) }),
  archive: ARCHIVE,
})

const SITE_SOURCE = z.object({
  upstream: z.object({ commit: z.string() }),
  contract: z.looseObject({
    universityLessonSubtype: z.number(),
    purchaseMarker: z.number(),
    universityHumanPrice: z.number(),
    maximumEligibleSkills: z.number(),
  }),
  nativeCompatibility: z.object({ originalEraRuntimeValidated: z.boolean() }),
  sourceRegions: z.array(
    z.object({ text: z.string(), textSha256: z.string() }),
  ),
})
const SITE = SCREEN.extend({
  name: z.string(),
  pendingNativeSaveReload: z.boolean(),
  editSaveReload: z.boolean(),
  sharedSourceAndUI: z.boolean(),
  reversedGlobalDefault: z.boolean(),
  markerAfterPurchase: z.number(),
  rewards: z.array(z.number()),
  universityLesson: z.boolean(),
  blockedPurchaseRejected: z.boolean(),
  completedLessonSaveReload: z.boolean(),
})
const SITES = REPORT.extend({ scenarios: z.array(SITE) })
const PAIR = z.object({
  upgraded: z.array(z.number()),
  baseline: z.array(z.number()),
})
const MILLS = SITES.extend({ windmillSourcePair: PAIR })
const OLD_SITE = z.object({
  legacyInput: z.number(),
  saveVersion: z.number(),
  scriptEdit: z.number(),
  editSaveReload: z.boolean(),
})
const CONSUMER = REPORT.extend({
  scenarios: z.tuple([OLD_SITE]).rest(z.unknown()),
})
const PAYOUT = z.looseObject({ nativePayout: z.number() })
const WEEK = REPORT.extend({ scenarios: z.tuple([PAYOUT]).rest(z.unknown()) })
const SITE_PROOF = BASE.omit({ nativeRegressions: true }).extend({
  reports: z
    .object({
      millsLandscape: MILLS,
      universitiesLandscape: SITES,
      touchPortrait: SITES,
      desktopMouse: SITES,
    })
    .catchall(SITES),
  legacyConsumers: z.record(z.string(), CONSUMER),
  firstWeek: WEEK,
  firstWeekOldControl: WEEK,
  regressions: z.record(z.string(), REPORT),
})

const RESOURCE_INPUTS = z.tuple([
  z.array(z.number()),
  z
    .array(
      z.looseObject({
        id: z.number(),
        key: z.string(),
        name: z.string(),
        scope: z.string(),
      }),
    )
    .nullable()
    .optional(),
])
const RESOURCE_ROW = z.looseObject({
  key: z.string(),
  id: z.number(),
  value: z.number(),
  name: z.string(),
  scope: z.string(),
})
const RESOURCE_ICON = z.looseObject({
  key: z.string(),
  scope: z.string(),
  baseline: z.boolean(),
})
const ICON_INPUTS = z.tuple([
  RESOURCE_ICON,
  z.array(z.object({ path: z.string(), url: z.string() })).optional(),
])

export const MITHRIL_FIXTURES = {
  resourceModule: z.object({
    RESOURCE_TYPES: z.array(z.tuple([z.string(), z.string()])),
    compactResource: z.function({ input: [z.unknown()], output: z.string() }),
    resourceDescriptors: z.function({
      input: RESOURCE_INPUTS,
      output: z.array(RESOURCE_ROW.extend({ baseline: z.boolean() })),
    }),
    resourceIconURL: z.function({ input: ICON_INPUTS, output: z.string() }),
    formatResourceCost: z.function({
      input: RESOURCE_INPUTS,
      output: z.string(),
    }),
  }),

  mithrilSites: SITE_PROOF,
  mithrilReference: SITE_SOURCE,
  mithrilDwellings: DWELLING_LEVELS,
  mithrilLive: LIVE,
}
export type DwellingLevelsProof = z.output<typeof DWELLING_LEVELS>
export type LiveLevelsProof = z.output<typeof LIVE>
export type SiteProof = z.output<typeof SITE_PROOF>
export type SiteScenario = z.output<typeof SITE>
