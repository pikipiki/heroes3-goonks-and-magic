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

const ZEUS_ABILITY = z.looseObject({ type: z.string() })
const ZEUS_ABILITIES = z
  .object({
    doubleShot: ZEUS_ABILITY,
    king3: ZEUS_ABILITY,
    initialUnusedSpellCharge: ZEUS_ABILITY,
    mindImmunity: ZEUS_ABILITY,
    noMeleePenalty: ZEUS_ABILITY,
    noWallPenalty: ZEUS_ABILITY,
  })
  .catchall(ZEUS_ABILITY)
const ZEUS_CREATURE = z.looseObject({
  cost: z.looseObject({ gems: z.number(), gold: z.number() }),
  abilities: ZEUS_ABILITIES,
  stackExperience: z.array(z.object({ bonus: ZEUS_ABILITY })),
  graphics: z.object({ missile: z.object({ projectile: z.string() }) }),
  sound: z.record(z.string(), z.string()),
})
const ZEUS_TOWN = z.object({
  creatures: z.array(z.array(z.string())),
  buildings: z.object({
    dwellingUp3Lvl7: z.object({
      name: z.string(),
      cost: z.record(z.string(), z.number()),
    }),
  }),
})
const EXPERIENCE_ROWS = z.array(z.unknown())

const EXPERIENCE_RANKS = z.tuple([
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
])
const ADMISSION_ROW = BANK_XP.extend({
  chances: EXPERIENCE_RANKS,
  executionOwner: z.string(),
})
const REMOVAL = z.object({
  rowKey: z.string(),
  line: z.number(),
  rawLineSha256: z.string(),
  expected: z.object({
    creature: z.number(),
    line: z.number(),
    code: z.string(),
    modifier: z.string(),
    values: z.array(z.number()),
  }),
})
const RETIREMENT = z.object({
  file: z.string(),
  jsonKey: z.string(),
  index: z.number(),
  sourceRowKey: z.string(),
  beforeFileSha256: z.string(),
  memberSha256: z.string(),
  expectedRow: z.unknown(),
  requiredAdmittedRows: z.array(z.string()).optional(),
})

export const EXPERIENCE_FIXTURES = {
  experienceRanks: EXPERIENCE_RANKS,
  admissionPolicy: z.object({
    schemaVersion: z.number(),
    contract: z.string(),
    archiveSha256: z.string(),
    executableSha256: z.string(),
    pluginSha256: z.string(),
    cohortSha256: z.string(),
    enabled: z.boolean(),
    mode: z.string(),
    nativeValidated: z.boolean(),
    rows: z.tuple([ADMISSION_ROW]).rest(ADMISSION_ROW),
    admittedRows: z.array(z.string()),
    validation: z.unknown(),
  }),
  migrationProposal: z.object({
    cohortSha256: z.string(),
    legacyFile: z.string(),
    legacyPlan: z.object({
      beforeSha256: z.string(),
      remove: z.array(REMOVAL),
    }),
    jsonRetirements: z.array(RETIREMENT),
    profileReview: z.object({ registryFile: z.string() }),
  }),
  profileChanges: z.object({
    changes: z.array(
      z.object({
        nativeId: z.string(),
        sourceId: z.number(),
        expected: z.unknown(),
        value: z.unknown(),
        sourceProofSha256: z.string(),
      }),
    ),
  }),
  experienceProfiles: z.object({
    creatures: z.record(z.string(), z.unknown()),
  }),
  creatureAbilities: z.record(
    z.string(),
    z.looseObject({ abilities: z.unknown().optional() }),
  ),
  experienceCompiler: z.object({
    parseCreatureExperience: z.function({
      input: [z.string()],
      output: EXPERIENCE_ROWS,
    }),
    compileCreatureExperience: z.function({
      input: [
        EXPERIENCE_ROWS,
        z.looseObject({
          creatureId: z.number(),
          installedRows: EXPERIENCE_ROWS,
          nativeExperienceProfile: z.boolean(),
          experienceBeforeAttack: z.string().optional(),
          resolveSpell: z.function({ input: [], output: z.string() }),
        }),
      ],
      output: z.object({ ok: z.boolean() }),
    }),
  }),
  zeusCreature: z.object({ guardianOfZeus: ZEUS_CREATURE }),
  zeusRuntime: z.object({
    creatures: z.object({
      'tum-era:guardianOfZeus': z.record(z.string(), z.unknown()),
    }),
  }),
  zeusTower: z.object({ 'core:tower': z.object({ town: ZEUS_TOWN }) }),
  zeusReport: z.object({
    activationReady: z.boolean(),
    nativeXPSourceRows: EXPERIENCE_ROWS,
    sourceUnportedXPRows: EXPERIENCE_ROWS,
    inactiveConfiguration: z.object({
      CastsSpell: z.number(),
      AfterActionSpellMastery: z.number(),
    }),
  }),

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
