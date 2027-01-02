import { z } from 'zod'

const XP_SOURCE = z.object({ sourceId: z.number() })
const BANK_XP = XP_SOURCE.extend({
  spell: z.number(),
  code: z.string(),
  cacheSlot: z.number(),
  nativeId: z.string(),
  sourceLine: z.number(),
  sourceOrdinal: z.number(),
  chances: z.array(z.number()),
})
const DWELLING_XP = BANK_XP.extend({ existingSourceOwner: z.boolean() })

const NATIVE_PROFILE = z.object({
  experienceMultiplier: z.number(),
  fullRank10: z.number(),
  rank11Extra: z.number(),
})
const CANDIDATE_ASSET = z.object({
  path: z.string(),
  sha256: z.string(),
  bytes: z.number(),
})

const COMMANDER_SCENARIO = z.object({
  type: z.number(),
  ai: z.boolean(),
  reserve: z.boolean(),
  legacy: z.boolean(),
  desktop: z.boolean(),
  raw: z.number(),
  checkpointReload: z.boolean(),
  completedText: z.string(),
  order: z.array(z.unknown()),
  packetOrder: z.array(z.string()),
  commanderLevels: z.array(z.number()),
})
const COMMANDER_REPORT = z.object({
  passed: z.boolean(),
  errors: z.array(z.unknown()),
  engineSha256: z.string(),
  scenarios: z.tuple([COMMANDER_SCENARIO]).rest(z.unknown()),
})
const COMMANDER_PROOF = z.looseObject({
  nativeReceiversAvailable: z.boolean(),
  engineSha256: z.string(),
  sourceBindings: z.record(z.string(), z.string()),
  nativeBuild: z.object({ exitCode: z.number() }),
  serialization: z.object({
    saveVersion: z.number(),
    previousSaveVersion: z.number(),
    choiceCount: z.number(),
    packetType: z.number(),
  }),
  sourceAudit: z.object({
    trackedFilesChecked: z.number(),
    mismatches: z.array(z.unknown()),
  }),
  reports: z
    .object({
      'faction-1': COMMANDER_REPORT,
      reserve: COMMANDER_REPORT,
      ai: COMMANDER_REPORT,
      cap: COMMANDER_REPORT,
      reference: COMMANDER_REPORT,
      baseline: COMMANDER_REPORT,
      suppressed: COMMANDER_REPORT,
      'hero-negative': COMMANDER_REPORT,
      negative: COMMANDER_REPORT,
      wrap: COMMANDER_REPORT,
      legacy940: COMMANDER_REPORT,
    })
    .catchall(COMMANDER_REPORT),
  oldReaderControl: z.object({
    scenarios: z
      .tuple([
        z.object({ readerVersion: z.number(), futureVersion: z.number() }),
      ])
      .rest(z.unknown()),
  }),
  regressionScenarioCount: z.number(),
  archive: z.object({ runtimeFiles: z.array(z.unknown()) }),
})

export const EXPERIENCE_FIXTURES = {
  fearDefinition: z.object({
    antichrist: z.object({
      abilities: z.object({ fearful: z.looseObject({ type: z.string() }) }),
    }),
  }),
  fearMarker: z.object({
    antichrist: z.object({
      abilities: z.object({ fearful: z.looseObject({ stacking: z.string() }) }),
    }),
  }),
  commanderExperience: COMMANDER_PROOF,
  closedDataset: z.object({
    activationReady: z.boolean(),
    candidateIds: z.array(z.number()),
    records: z.array(
      z.object({
        eraId: z.number(),
        obligations: z.array(z.unknown()),
        assets: z.array(CANDIDATE_ASSET),
        experienceFinalization: z
          .object({ usesNativeLevel: z.boolean() })
          .optional(),
      }),
    ),
  }),
  closedProfiles: z.object({ creatures: z.record(z.string(), NATIVE_PROFILE) }),
  closedCandidates: z.record(z.string(), z.unknown()),
  closedDefinition: z.object({
    shots: z.number().optional(),
    abilities: z.record(z.string(), z.object({ type: z.string() })),
  }),
  admittedXp: z.object({ rows: z.array(XP_SOURCE) }),
  bankXp: z.object({ cohortSha256: z.string(), rows: z.array(BANK_XP) }),
  dwellingXp: z.object({
    cohortSha256: z.string(),
    rows: z.array(DWELLING_XP),
  }),
}
