import { z } from 'zod'

const ABILITY = z.object({ type: z.string() })
const CREATURE = z.looseObject({
  description: z.string(),
  abilities: z.record(z.string(), ABILITY),
})
const ROSTER = z.object({
  adibou: CREATURE,
  adibouRoyal: CREATURE.extend({
    abilities: z
      .looseObject({
        royalHoot: ABILITY,
        hootPower: ABILITY.extend({ val: z.number() }),
      })
      .and(z.record(z.string(), ABILITY)),
  }),
})
const REPORT = z.looseObject({
  passed: z.boolean(),
  errors: z.array(z.unknown()),
  engineSha256: z.string(),
})
const SCENARIO = z.looseObject({
  name: z.string(),
  campaignTransfer: z.boolean(),
})
const BUILD = z.looseObject({ exitCode: z.number() })
const NATIVE_PROOF = z.looseObject({
  sourceBindings: z.record(z.string(), z.string()),
  nativeBuild: BUILD,
})
const SIGNED_EXPERIENCE = NATIVE_PROOF.extend({
  linuxSanitizers: BUILD,
  sourceAudit: z.looseObject({ trackedFilesChecked: z.number() }),
  serialization: z.looseObject({ saveVersion: z.number() }),
  reports: z.record(
    z.string(),
    REPORT.extend({ scenarios: z.array(SCENARIO) }),
  ),
  nativeRegressions: z.record(z.string(), REPORT),
  oldEngineControl: z.looseObject({ observedCompanionReward: z.number() }),
})
const OUTCOME = z.looseObject({
  campaignTransfer: z.boolean(),
  viewport: z.object({ width: z.number() }),
})
const OUTCOME_REPORT = REPORT.extend({ scenarios: z.array(OUTCOME) })
const OLD_SCENARIO = z.looseObject({ campaignTransfer: z.boolean() })
const BATTLE_OUTCOMES = NATIVE_PROOF.extend({
  source: z.looseObject({ noWinnerOrDrawGuard: z.boolean() }),
  reports: z
    .object({
      touchPortrait: OUTCOME_REPORT,
      touchLandscape: OUTCOME_REPORT,
      desktopMouse: OUTCOME_REPORT,
    })
    .catchall(OUTCOME_REPORT),
  historicalControl: REPORT.extend({
    scenarios: z.tuple([OLD_SCENARIO]).rest(OLD_SCENARIO),
  }),
  regressions: z.record(z.string(), REPORT),
  previousEngineSave: z.looseObject({ passed: z.boolean() }),
})
const MITHRIL_SCENARIO = z.looseObject({
  choice: z.number(),
  globalModule: z.boolean(),
  active: z.boolean(),
  viewport: z.object({ width: z.number() }),
})
const MITHRIL_REPORT = REPORT.extend({ scenarios: z.array(MITHRIL_SCENARIO) })
const MITHRIL_OPTIONS = NATIVE_PROOF.extend({
  reports: z
    .object({
      touchLandscape: MITHRIL_REPORT,
      touchPortrait: MITHRIL_REPORT,
      desktopMouse: MITHRIL_REPORT,
    })
    .catchall(MITHRIL_REPORT),
  oldEngineControl: REPORT.extend({
    scenarios: z
      .tuple([z.looseObject({ error: z.string() })])
      .rest(z.unknown()),
  }),
  previousEngineSave: z.object({ passed: z.boolean() }),
})
const RANDOM_VECTORS = z.object({
  source: z.object({ commit: z.string() }),
  vectors: z.array(
    z.looseObject({ seed: z.number(), shuffle: z.array(z.number()) }),
  ),
  startupVectors: z.array(
    z.object({ state: z.array(z.number()), sequence: z.array(z.number()) }),
  ),
})
const FEAR_BONUS = z.looseObject({ stacking: z.string().optional() })
const FEAR_ACTOR = z.object({
  stackExperience: z.array(z.object({ bonus: FEAR_BONUS })).optional(),
})
const CLASS_LABEL = z.object({ text: z.object({ name: z.string() }) })
const FIXTURES = {
  classLabels: z.record(z.string(), z.union([z.string(), CLASS_LABEL])),
  phrases: z.record(z.string(), z.string()),
  fearActors: z.record(z.string(), FEAR_ACTOR),
  mithrilOptions: MITHRIL_OPTIONS,
  randomVectors: RANDOM_VECTORS,
  randomResult: z.looseObject({ choice: z.number() }),
  roster: ROSTER,
  signedExperience: SIGNED_EXPERIENCE,
  battleOutcomes: BATTLE_OUTCOMES,
}

function matchesFixture<Name extends keyof typeof FIXTURES>(
  input: unknown,
  name: Name,
): input is z.output<(typeof FIXTURES)[Name]> {
  return FIXTURES[name].safeParse(input).success
}

export function requireFixture<Name extends keyof typeof FIXTURES>(
  input: unknown,
  name: Name,
): z.output<(typeof FIXTURES)[Name]> {
  if (!matchesFixture(input, name)) {
    throw new Error('Invalid test fixture: ' + name)
  }

  return input
}
