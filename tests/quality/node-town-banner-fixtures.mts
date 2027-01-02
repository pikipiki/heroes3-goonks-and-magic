import { z } from 'zod'

const REPORT = z.object({
  passed: z.boolean(),
  engineSha256: z.string(),
  errors: z.array(z.unknown()),
})
const SCENARIO = z.looseObject({
  active: z.boolean(),
  records: z.array(z.unknown()),
  days: z.array(z.object({ day: z.number(), count: z.number() })),
  day1SaveReload: z.boolean(),
  frozenRuleSurvivesReversedDefaults: z.boolean(),
})
const BANNER_REPORT = REPORT.extend({
  scenarios: z.tuple([SCENARIO]).rest(z.unknown()),
})
const FIGHT = SCENARIO.extend({
  pickup: z.object({
    input: z.string(),
    battle: z.object({ guardian: z.string() }),
  }),
})
const FIGHT_REPORT = REPORT.extend({
  scenarios: z.tuple([FIGHT]).rest(z.unknown()),
})
const OPTION = SCENARIO.extend({ sourceOptions: z.boolean() })
const OPTION_REPORT = REPORT.extend({
  scenarios: z.tuple([OPTION]).rest(z.unknown()),
})
const PICKUP = SCENARIO.extend({
  pickup: z.object({
    input: z.string(),
    inactiveGuardDidNotFight: z.boolean(),
    artifacts: z.array(z.unknown()),
  }),
})
const LEGACY = SCENARIO.extend({
  legacyInput: z.number(),
  configured: z.boolean(),
})
const BANNER_REPORTS = z
  .object({
    blocked3: BANNER_REPORT,
    inheritOn: BANNER_REPORT,
    off: BANNER_REPORT,
    inheritOff: BANNER_REPORT,
    banned: BANNER_REPORT,
    pickup: REPORT.extend({ scenarios: z.tuple([PICKUP]).rest(z.unknown()) }),
    fightTouch: FIGHT_REPORT,
    fightDesktop: FIGHT_REPORT,
    sourceOptions: OPTION_REPORT,
    sourceBan: OPTION_REPORT,
    legacy: REPORT.extend({ scenarios: z.tuple([LEGACY]).rest(z.unknown()) }),
  })
  .catchall(BANNER_REPORT)
const COMPARISON = z.object({
  difficulty: z.number(),
  expectedKeys: z.array(z.string()),
  observedLiteralKeys: z.array(z.string()),
})
const REGION = z.object({ regions: z.array(z.unknown()) })
const REFERENCE = z.object({ originalReportSha256: z.string(), report: REGION })
const DIFFICULTY = REGION.extend({
  difficultyGuardTable: z.array(
    z.object({ creatureByTownType: z.array(z.unknown()) }),
  ),
})
const FIRST = REFERENCE.extend({ report: DIFFICULTY })

export const BANNER_REFERENCE = z.object({
  originalRuntimeObserved: z.boolean(),
  reaEvidence: z.boolean(),
  sourceScriptSha256: z.string(),
  reports: z.tuple([FIRST]).rest(REFERENCE),
})
export const BANNER_PROOF = {
  nativeBuild: z.object({ exitCode: z.number() }),
  sourceAudit: z.object({
    trackedFilesChecked: z.number(),
    mismatches: z.array(z.unknown()),
  }),
  serialization: z.object({
    saveVersion: z.number(),
    previousSaveVersion: z.number(),
    choiceCount: z.number(),
  }),
  archive: z.object({ runtimeFiles: z.array(z.unknown()) }),
  reports: BANNER_REPORTS,
  prototypeComparison: z.array(COMPARISON),
  historicalControl: z.object({
    engineSha256: z.string(),
    scenarios: z
      .tuple([z.object({ saveVersion: z.number() })])
      .rest(z.unknown()),
  }),
  parallelUiIntegration: z.object({
    sourceBindings: z.record(z.string(), z.string()),
    stability: z.object({ caseCount: z.number(), inputCount: z.number() }),
    nativeReports: z.record(z.string(), REPORT),
  }),
  radio: z.object({
    cases: z.array(z.unknown()),
    errors: z.array(z.unknown()),
  }),
  regressions: z.record(
    z.string(),
    REPORT.extend({ scenarioCount: z.number() }),
  ),
}
