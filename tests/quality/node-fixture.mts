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
const FIXTURES = {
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
