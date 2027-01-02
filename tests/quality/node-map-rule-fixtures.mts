import { z } from 'zod'

const NUMBERS = z.array(z.number())
const DIGEST = z.object({ sha256: z.string() })
const REFERENCE = z.object({
  originalRuntimeObserved: z.boolean(),
  reaEvidence: z.boolean(),
  source: DIGEST,
})
const RULES = z.object({
  enabled: z.boolean(),
  implementedCodes: NUMBERS,
  completeRules: z.boolean(),
  source77CatalogueCodes: NUMBERS,
  additionalImplementedCodes: NUMBERS,
  source77ImplementedCodes: NUMBERS,
})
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
const PROOF = z.looseObject({
  engineSha256: z.string(),
  sourceBindings: z.record(z.string(), z.string()),
  nativeBuild: z.object({ exitCode: z.number() }),
  sourceAudit: z.object({ mismatches: z.array(z.unknown()) }),
  serialization: z.object({ saveVersion: z.number(), choiceCount: z.number() }),
  oldReaderControl: z.object({
    scenarios: z.tuple([REJECTION]).rest(z.unknown()),
  }),
  radio: z.object({
    cases: z.array(z.unknown()),
    errors: z.array(z.unknown()),
  }),
  regressions: z.record(
    z.string(),
    REPORT.extend({ scenarioCount: z.number() }),
  ),
})
const SHOT_SOURCE = REFERENCE.extend({
  staticReport: DIGEST,
  contract: z.object({
    experienceRows: z.array(z.array(z.number().nullable())),
    baseShooterOnly: z.boolean(),
    baseShotCountRetained: z.boolean(),
    artifactSourcePreserved: z.boolean(),
    laterGenericEaWritesAdmitted: z.boolean(),
  }),
})
const HEALTH = z.object({ health: z.number() })
const SHOT = z.object({
  pendingSaveReload: z.boolean(),
  reversedGlobalDefault: z.boolean(),
  onceOnlyHealth: z.boolean(),
  absoluteHealthEdit: z.boolean(),
  active: z.boolean(),
  experience: z.boolean(),
  artifact: z.boolean(),
  initial: HEALTH,
  edited: HEALTH,
  experienced: z.object({ experienceRank: z.number() }),
  secondBattle: z.object({ canShoot: z.boolean(), remainingShots: z.number() }),
  details: z.object({ defense: z.number(), abilities: z.array(z.string()) }),
})
const SHOT_REPORT = REPORT.extend({
  scenarios: z.tuple([SHOT]).rest(z.unknown()),
})
const PREVIEW = SHOT_REPORT.extend({
  recruitmentCreaturePreview: z.array(HEALTH.extend({ shooter: z.boolean() })),
})
const LEGACY_SHOT = z.object({
  legacyInput: z.number(),
  legacyDoesNotEnableRule: z.boolean(),
})
const SHOOTING = PROOF.extend({
  reports: z
    .object({
      active: SHOT_REPORT,
      off: SHOT_REPORT,
      artifact: SHOT_REPORT,
      noExperience: SHOT_REPORT,
      preview: PREVIEW,
    })
    .catchall(SHOT_REPORT),
  legacyConsumer: z.object({
    scenarios: z.tuple([LEGACY_SHOT]).rest(z.unknown()),
  }),
})
const DARK_SOURCE = REFERENCE.extend({
  staticReports: z.record(z.string(), DIGEST),
  contract: z.object({
    turnStartHidesMap: z.boolean(),
    genericHeTeleportTriggersMoveHook: z.boolean(),
    unhFourthArgument: z.string(),
    nativeSupportedRadius: NUMBERS,
  }),
})
const CIRCLE = z.object({
  center: NUMBERS,
  diagonal: NUMBERS,
  outside: NUMBERS,
})
const PIXELS = z.array(NUMBERS)
const DARK = z.object({
  bothMapLevels: z.boolean(),
  ownedSightPreserved: z.boolean(),
  noTurnStartClear: z.boolean(),
  pendingSaveReload: z.boolean(),
  reversedGlobalDefault: z.boolean(),
  active: z.boolean(),
  allied: z.boolean(),
  circle: CIRCLE,
  initial: PIXELS,
  day2BeforeMove: PIXELS,
  afterMove: PIXELS,
  day2AfterMove: PIXELS,
})
const DARK_REPORT = REPORT.extend({
  scenarios: z.tuple([DARK]).rest(z.unknown()),
})
const HISTORY = z.object({
  scenarios: z.tuple([z.object({ circle: CIRCLE })]).rest(z.unknown()),
})
const LEGACY_DARK = z.object({
  legacyInput: z.number(),
  active: z.boolean(),
  configured: z.boolean(),
})
const DARKNESS = PROOF.extend({
  reports: z.object({
    active: DARK_REPORT,
    allied: DARK_REPORT,
    off: DARK_REPORT,
    inheritOn: DARK_REPORT,
    inheritOff: DARK_REPORT,
    circle0: DARK_REPORT,
    circle1: DARK_REPORT,
    circleAll: DARK_REPORT,
    circle8: DARK_REPORT,
    circleAlliedPreserve: DARK_REPORT,
  }),
  historicalControls: z.object({ circle0: HISTORY, circle1: HISTORY }),
  legacyConsumer: z.object({
    scenarios: z.tuple([LEGACY_DARK]).rest(z.unknown()),
  }),
})

const DOUBLE_SOURCE = z.object({
  source: DIGEST,
  runtimeOriginalEraValidated: z.boolean(),
  contract: z.object({
    minimumArtifactId: z.number(),
    initialMarker: z.number(),
    clearOnlyMarker: z.number(),
    extraCopyOnlyBelowTotal: z.number(),
    extraCopyDestination: z.string(),
    counterWornRecords: z.number(),
    counterBackpackRecords: z.number(),
    failedPrimaryStillConsumesMarker15: z.boolean(),
    implicitAssemblyPartsCounted: z.boolean(),
    independentLocksDoNotExcludeRealRecords: z.boolean(),
  }),
})
const PICKUP = z.looseObject({
  name: z.string(),
  before: NUMBERS,
  after: NUMBERS,
  markerAfter: z.number(),
  guardDeclinePreserved: z.boolean(),
  input: z.string(),
  viewport: z.object({ width: z.number() }),
})
const PICKUPS = REPORT.extend({ scenarios: z.array(PICKUP) })
const AI_PICKUP = z.object({
  copies: z.number(),
  actualAIAdventureTurn: z.boolean(),
  pendingNativeSaveReload: z.boolean(),
  globalReversalPreserved: z.boolean(),
})
const OLD_PICKUP = z.object({
  inputVersion: z.number(),
  saveVersion: z.number(),
  noRetroactiveDoublePickup: z.boolean(),
  noRetroactiveMarking: z.boolean(),
  physicalCopies: z.number(),
})
const PICKUP_STATE = z.object({
  marker: z.number(),
  copies: z.number(),
  groundObjects: z.number(),
})
const FAILED = z.object({
  first: PICKUP_STATE,
  retry: PICKUP_STATE,
  pendingNativeSaveReload: z.boolean(),
  independentInventoryCheck: z.boolean(),
})
const DOUBLE = PROOF.extend({
  reports: z
    .object({
      touchLandscape: PICKUPS,
      touchPortrait: PICKUPS,
      desktopMouse: PICKUPS,
    })
    .catchall(PICKUPS),
  ai: REPORT.extend({ scenarios: z.array(AI_PICKUP) }),
  legacyConsumer: z.object({
    scenarios: z.tuple([OLD_PICKUP]).rest(z.unknown()),
  }),
  failedPrimary: REPORT.extend({
    scenarios: z.tuple([FAILED]).rest(z.unknown()),
  }),
  radio: PROOF.shape.radio.extend({ passed: z.boolean() }),
  linuxSanitizers: z.object({
    tests: z.array(z.object({ exitCode: z.number() })),
  }),
})

export const MAP_RULE_FIXTURES = {
  doubleSource: DOUBLE_SOURCE,
  doubleProof: DOUBLE,
  mapCatalogue: RULES,
  shootingSource: SHOT_SOURCE,
  shootingProof: SHOOTING,
  darknessSource: DARK_SOURCE,
  darknessProof: DARKNESS,
}
export type DarknessControlsProof = z.output<typeof DARKNESS>
export type ShootingControlsProof = z.output<typeof SHOOTING>
export type PickupProof = z.output<typeof DOUBLE>
export type Pickup = z.output<typeof PICKUP>
