import { MAP_FIXTURES } from './node-map-fixtures.mts'
import { RUNTIME_FIXTURES } from './node-runtime-fixtures.mts'
import { PROGRESSION_FIXTURES } from './node-progression-fixtures.mts'
import { CAMPAIGN_FIXTURES } from './node-campaign-fixtures.mts'
import { z } from 'zod'
import { CONTENT_FIXTURES } from './node-content-fixtures.mts'
import {
  DAILY_EYES,
  RANGE_EYES,
  DRAGON_DAILY,
} from './node-evolution-fixtures.mts'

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
const MAP_RULES = z.looseObject({ implementedCodes: z.array(z.number()) })
const NATIVE_SCENARIO = z.record(z.string(), z.unknown())
const NATIVE_CONTROL = REPORT.extend({
  scenarios: z.tuple([NATIVE_SCENARIO]).rest(NATIVE_SCENARIO),
})
const MAP_VALIDATION = NATIVE_PROOF.extend({
  serialization: z.looseObject({ saveVersion: z.number() }),
  sourceAudit: z.looseObject({ mismatches: z.array(z.unknown()) }),
  oldReaderControl: NATIVE_CONTROL,
})
const CHECKPOINT = z.looseObject({ packetOrder: z.array(z.string()) })
const CHECKPOINT_REPORT = REPORT.extend({
  scenarios: z.tuple([CHECKPOINT]).rest(CHECKPOINT),
})
const ARCHIVE = z.object({ runtimeFiles: z.array(z.unknown()) })
const COMMANDER_CHOICES = MAP_VALIDATION.extend({
  archive: ARCHIVE,
  checkpoints: z
    .object({ first: CHECKPOINT_REPORT, last: CHECKPOINT_REPORT })
    .catchall(CHECKPOINT_REPORT),
  wordRegressions: z.record(z.string(), REPORT),
  regressions: z.record(z.string(), REPORT),
  nativeBattleBoundary: NATIVE_CONTROL,
})
const SOURCE_DIGEST = z.object({ sha256: z.string() })
const PRICE_REFERENCE = z.looseObject({
  source: SOURCE_DIGEST,
  staticReports: z.record(z.string(), SOURCE_DIGEST),
  contract: z.record(z.string(), z.unknown()),
})
const PRICE_SCENARIO = z.looseObject({
  humanGold: z.number(),
  enabled: z.boolean(),
})
const PRICE_REPORT = REPORT.extend({ scenarios: z.array(PRICE_SCENARIO) })
const COUNTED_REPORT = REPORT.extend({ scenarioCount: z.number() })
const CREATURE_PRICES = MAP_VALIDATION.extend({
  reports: z
    .object({
      calendar: PRICE_REPORT,
      'desktop-off': PRICE_REPORT,
      'portrait-on': PRICE_REPORT,
      'purchases-touch': PRICE_REPORT.extend({
        purchases: z.record(z.string(), z.unknown()),
      }),
    })
    .catchall(PRICE_REPORT),
  legacyConsumer: PRICE_REPORT,
  regressions: z.record(z.string(), COUNTED_REPORT),
  radio: z.looseObject({ cases: z.array(z.unknown()) }),
})
const AMBUSH_REFERENCE = z.looseObject({
  nativeBuild: z.undefined().optional(),
  sourceScriptSha256: z.string(),
  reports: z.array(
    z.looseObject({ report: z.object({ regions: z.array(z.unknown()) }) }),
  ),
})
const PROGRESSION_SCENARIO = z.looseObject({
  progressionKinds: z.array(z.unknown()),
  progressedHero: z.object({ level: z.number() }),
})
const ARMY_PROOF = MAP_VALIDATION.extend({
  sourceScriptSha256: z.undefined().optional(),
  archive: ARCHIVE,
  reports: z
    .object({
      portrait: NATIVE_CONTROL,
      offer: NATIVE_CONTROL,
      legacyDesktop: NATIVE_CONTROL,
      defeat: NATIVE_CONTROL,
      progression: REPORT.extend({
        scenarios: z.tuple([PROGRESSION_SCENARIO]).rest(NATIVE_SCENARIO),
      }),
    })
    .catchall(NATIVE_CONTROL),
  historicalControl: NATIVE_CONTROL,
  regressions: z.record(z.string(), COUNTED_REPORT),
  uiRebuild: z.object({
    stability: z.looseObject({ caseCount: z.number() }),
    nativeReports: z.record(z.string(), REPORT),
    sourceBindings: z.record(z.string(), z.string()),
  }),
  privateFixtureScope: z.object({
    productionDiagnosticExportInstalled: z.boolean(),
  }),
  catalogue: z.looseObject({ choiceCount: z.number() }),
})
const BANK_REWARD = z.looseObject({
  guards: z.array(z.looseObject({ type: z.string(), amount: z.number() })),
})
const SEMINARIUM = z.looseObject({
  rewards: z.array(BANK_REWARD),
  templates: z.object({ base0: z.object({ animation: z.string() }) }),
})
const CASTING_PROOF = z.object({
  cast: z.object({ actor: z.string(), sourcePower: z.number() }),
})
const MAP_PLAYER = z.looseObject({
  mainTown: z.object({ generateHero: z.boolean() }),
  allowedFactions: z.object({ anyOf: z.array(z.string()) }),
})
const MAP_OBJECT = z.object({
  x: z.number(),
  y: z.number(),
  type: z.string(),
  subtype: z.string(),
  options: z.record(z.string(), z.unknown()),
  template: z.object({ mask: z.array(z.string()) }),
})
const GOONKS_MAP = z.object({
  header: z.looseObject({
    players: z.record(z.string(), MAP_PLAYER),
    mapLevels: z.object({ surface: z.unknown() }),
  }),
  objects: z.array(MAP_OBJECT),
  terrain: z.array(z.array(z.unknown())),
})
const BUNDLED_MAP = z.object({
  header: z.object({
    mods: z.array(z.object({ modId: z.string() })),
    description: z.string(),
  }),
  objects: z.array(z.object({ instanceName: z.string(), type: z.string() })),
})
const TILE_PROOF = MAP_VALIDATION.extend({
  linuxSanitizers: BUILD,
  reports: z.record(z.string(), NATIVE_CONTROL),
  legacyProducer: NATIVE_CONTROL,
  legacyConsumer: NATIVE_CONTROL,
  regressions: z.record(z.string(), REPORT),
})
const FIXTURES = {
  ...RUNTIME_FIXTURES,
  ...CAMPAIGN_FIXTURES,
  ...CONTENT_FIXTURES,
  ...MAP_FIXTURES,
  ...PROGRESSION_FIXTURES,
  hostedClaim: z.looseObject({ code: z.string(), claimId: z.string() }),
  hostedGames: z
    .tuple([z.looseObject({ matchId: z.string() })])
    .rest(z.unknown()),
  hostedCreation: z.looseObject({ scenario: z.string() }),
  tileProof: TILE_PROOF,
  dailyEyes: DAILY_EYES,
  eyesRange: RANGE_EYES,
  dragonDaily: DRAGON_DAILY,
  archivedMod: z.looseObject({ keepDisabled: z.boolean() }),
  bundledMaps: z.tuple([BUNDLED_MAP, BUNDLED_MAP]),
  mapNames: z.array(z.string()),
  goonksMap: GOONKS_MAP,
  modManifest: z.object({ objects: z.array(z.string()) }),
  bankDefinition: z.object({
    'core:creatureBank': z.object({
      types: z.object({ eraBank45: SEMINARIUM }),
    }),
  }),
  faerie: z.looseObject({
    protectionOrder: z.unknown().optional(),
    native: z.object({ report: z.record(z.string(), CASTING_PROOF) }),
  }),
  temporaryArmies: z.union([AMBUSH_REFERENCE, ARMY_PROOF]),
  commanderChoices: COMMANDER_CHOICES,
  mapRules: MAP_RULES,
  priceReference: PRICE_REFERENCE,
  creaturePrices: CREATURE_PRICES,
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
