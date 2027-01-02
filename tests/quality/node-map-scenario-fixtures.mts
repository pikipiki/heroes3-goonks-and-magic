import { z } from 'zod'

const NUMBERS = z.array(z.number())
const BUILD = z.looseObject({ exitCode: z.number() })
const FRAGMENT = z.object({ text: z.string(), sha256: z.string() })
const REPORT = z.looseObject({
  passed: z.boolean(),
  errors: z.array(z.unknown()),
  engineSha256: z.string(),
})
const SCENARIO = z.looseObject({
  configured: z.boolean(),
  choice: z.number(),
  active: z.boolean(),
  nativeSaveReload: z.boolean(),
  reversedGlobalDefault: z.boolean(),
  viewport: z.object({ width: z.number() }),
  input: z.string(),
})
const BASE = z.looseObject({
  sourceBindings: z.record(z.string(), z.string()),
  engineSha256: z.string(),
  nativeBuild: BUILD,
  upstreamReference: z.object({ fragments: z.array(FRAGMENT) }),
})
const COMBAT = BASE.extend({
  upstreamReference: BASE.shape.upstreamReference.extend({ rule: z.number() }),
  linuxSanitizers: BUILD,
  sourceAudit: z.object({
    trackedFilesChecked: z.number(),
    mismatches: z.array(z.unknown()),
  }),
  serialization: z.object({
    catalogueCounts: NUMBERS,
    previousSaveVersion: z.number(),
    newSaveVersion: z.number(),
  }),
  oldReaderControl: z.object({
    futureVersion: z.number(),
    readerVersion: z.number(),
    rejectedBeforeScriptExecution: z.boolean(),
  }),
  nativeRegressions: z.record(z.string(), REPORT),
  mobileUI: z.object({ passed: z.boolean(), cases: z.array(z.unknown()) }),
})
const FLYING = SCENARIO.extend({
  actorKey: z.string(),
  control: z.string().nullable(),
  affected: z.boolean(),
  flying: z.boolean(),
  actorDamage: z.number(),
  targetDamage: z.number(),
  remainingRetaliations: z.number(),
  nativeSaveVersion: z.number(),
  abilities: z
    .object({ 'core:ballista': z.array(z.string()) })
    .catchall(z.array(z.string())),
})
const FLIGHT_REPORT = REPORT.extend({
  scenarios: z.tuple([FLYING]).rest(FLYING),
})
const LEGACY_FLIGHT = z.object({
  legacySeventeenChoiceSave: z.boolean(),
  active: z.boolean(),
  flying: z.boolean(),
  actorDamage: z.number(),
})
const GROUNDED = COMBAT.extend({
  preGroundedProgramSha256: z.string(),
  reports: z
    .object({
      touchLandscape: FLIGHT_REPORT,
      touchPortrait: FLIGHT_REPORT,
      desktopMouse: FLIGHT_REPORT,
    })
    .catchall(FLIGHT_REPORT),
  legacySave: z.object({
    scenarios: z.tuple([LEGACY_FLIGHT]).rest(z.unknown()),
  }),
})
const SPEED = SCENARIO.extend({
  rawSpeeds: z.tuple([z.number(), z.number(), z.number()]).rest(z.number()),
  message: z.string(),
  nativeSaveVersion: z.number(),
  battleSpeeds: z.object({
    nativeGrassBonus: z.number(),
    actor: z.number(),
    enemy: z.number(),
  }),
})
const SPEED_REPORT = REPORT.extend({ scenarios: z.tuple([SPEED]).rest(SPEED) })
const LEGACY_SPEED = z.object({
  legacyEighteenChoiceSave: z.boolean(),
  active: z.boolean(),
  rawSpeeds: NUMBERS,
})
const PRODUCER = z.object({ nativeSaveVersion: z.number() })
const INVERTED = COMBAT.extend({
  programFileSha256: z.string(),
  reports: z
    .object({
      touchLandscape: SPEED_REPORT,
      touchPortrait: SPEED_REPORT,
      desktopMouse: SPEED_REPORT,
    })
    .catchall(SPEED_REPORT),
  legacySave: z.object({
    scenarios: z.tuple([LEGACY_SPEED]).rest(z.unknown()),
  }),
  legacyProducer: z.object({
    scenarios: z.tuple([PRODUCER]).rest(z.unknown()),
  }),
})
const GRAIL = SCENARIO.extend({
  conflux: z.string().nullable(),
  types: NUMBERS,
  initial: NUMBERS,
  removed: NUMBERS,
  next: NUMBERS,
  firstStock: z.number(),
  freeConstructionPreservesDailyAllowance: z.boolean(),
  postRemovalNativeSaveReload: z.boolean(),
  startingGold: z.number(),
  day2Gold: z.number(),
  day3Gold: z.number(),
})
const GRAIL_REPORT = REPORT.extend({
  programFileSha256: z.record(z.string(), z.string()),
  scenarios: z.array(GRAIL),
})
const INITIAL = z.object({ initial: NUMBERS })
const DISABLED = z.object({ grailRemainsDisabled: z.boolean() })
const MERGED = REPORT.extend({ scenarios: z.array(z.unknown()) })
const GRAILS = BASE.extend({
  reports: z
    .object({
      touchLandscape: GRAIL_REPORT,
      touchPortrait: GRAIL_REPORT,
      desktopMouse: GRAIL_REPORT,
    })
    .catchall(GRAIL_REPORT),
  historicalControl: z.object({
    engineSha256: z.string(),
    scenarios: z.tuple([INITIAL]).rest(z.unknown()),
  }),
  legacyFourteenChoiceSave: z.object({
    scenarios: z.tuple([DISABLED]).rest(z.unknown()),
  }),
  previousEngineSave: z.object({ passed: z.boolean() }),
  postMergeValidation: z.object({
    nativeBuild: BUILD,
    engineSha256: z.string(),
    reports: z.record(z.string(), MERGED),
  }),
})

export const MAP_SCENARIOS = {
  grails: GRAILS,
  grounded: GROUNDED,
  inverted: INVERTED,
}
export type GrailReportsProof = z.output<typeof GRAILS>
export type FlightControlsProof = z.output<typeof GROUNDED>
export type SpeedControlsProof = z.output<typeof INVERTED>
