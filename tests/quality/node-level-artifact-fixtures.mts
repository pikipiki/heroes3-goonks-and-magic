import { z } from 'zod'
import { MAP_RULE_FIXTURES } from './node-map-rule-fixtures.mts'

const REFERENCES = MAP_RULE_FIXTURES.darknessSource
const SOURCE = REFERENCES.extend({
  contract: z.object({
    sharedMutablePool: z.boolean(),
    fixedDisabled: z.array(z.number()),
    humanLevel1To4RewardCount: z.number(),
    humanLastCountedLevel: z.number(),
    equipmentSlotOrder: z.array(z.number()),
    backpackCapacity: z.number(),
    summaryIconsPerPage: z.number(),
  }),
})
const REPORT = z.object({
  passed: z.boolean(),
  engineSha256: z.string(),
  errors: z.array(z.unknown()),
})
const TOGGLE = z.object({ enabled: z.boolean() })
const MODES = REPORT.extend({ scenarios: z.tuple([TOGGLE]).rest(z.unknown()) })
const LAYOUT = z.object({
  display: z.string(),
  confirmVisible: z.boolean(),
  blockedTouchAncestor: z.unknown(),
})
const REWARD = z.object({
  pendingSkillSaveReload: z.boolean(),
  pendingSummarySaveReload: z.boolean(),
})
const PAGE = REWARD.extend({
  rewardCount: z.number(),
  summaries: z.number(),
  touchArtifactInspection: z.boolean(),
  summaryLayouts: z.array(LAYOUT),
  primaryGainsAppliedOnce: z.boolean(),
  resultSaveReload: z.boolean(),
})
const PAGES = REPORT.extend({ scenarios: z.tuple([PAGE]).rest(z.unknown()) })
const VISIT = REWARD.extend({
  nonzeroSelectedRewardRestored: z.boolean(),
  sourceCampaignNotHoldingVisit: z.boolean(),
  completedSaveReload: z.boolean(),
  manaAfter: z.number(),
})
const VISITS = REPORT.extend({ scenarios: z.tuple([VISIT]).rest(z.unknown()) })
const DRAW = z.object({
  deterministicNextDraws: z.boolean(),
  combinedPrototypeEligible: z.boolean(),
  disabled141Excluded: z.boolean(),
})
const POOL = REPORT.extend({ scenarios: z.tuple([DRAW]).rest(z.unknown()) })
const DECISION = z.object({
  alreadySeenDoesNotAskAgain: z.boolean(),
  ai: z.boolean(),
})
const ASSEMBLY = REPORT.extend({
  scenarios: z.tuple([DECISION]).rest(z.unknown()),
})
const REFUSAL = z.object({
  nativeRefusalSurvivesSave: z.boolean(),
  sourceGrantDoesNotRepeatNativePrompt: z.boolean(),
})
const NATIVE = REPORT.extend({
  scenarios: z.tuple([REFUSAL]).rest(z.unknown()),
})
const PLACEMENT = z.object({
  reserveAutomaticAssembly: z.boolean(),
  failedPlacementDoesNotReplaceEquipment: z.boolean(),
})
const EQUIPMENT = REPORT.extend({
  scenarios: z.tuple([PLACEMENT]).rest(z.unknown()),
})
const CASES = z.object({
  on: MODES,
  off: MODES,
  inheritOn: MODES,
  inheritOff: MODES,
  pagesTouch: PAGES,
  pagesLandscape: PAGES,
  pagesDesktop: PAGES,
  town: VISITS,
  object: VISITS,
  pool: POOL,
  poolCombo: POOL,
  reject: ASSEMBLY,
  nativeAssembly: NATIVE,
  ai: ASSEMBLY,
  reserve: EQUIPMENT,
  full: EQUIPMENT,
  accept: ASSEMBLY,
})
const LEGACY_REWARD = z.object({
  legacyInput: z.number(),
  configured: z.boolean(),
  oldMapRuleRemainsDisabled: z.boolean(),
  level: z.number(),
})
const BASE = MAP_RULE_FIXTURES.doubleProof.pick({
  sourceBindings: true,
  engineSha256: true,
  nativeBuild: true,
  sourceAudit: true,
  oldReaderControl: true,
  regressions: true,
})
const PROOF = BASE.extend({
  serialization: z.object({
    saveVersion: z.number(),
    choiceCount: z.number(),
    newJsonSystem: z.string(),
  }),
  linuxSanitizers: z.object({
    sanitizers: z.array(z.string()),
    exitCode: z.number(),
  }),
  radio: z.object({
    cases: z.array(z.unknown()),
    errors: z.array(z.unknown()),
  }),
  legacyConsumer: z.object({
    scenarios: z.tuple([LEGACY_REWARD]).rest(z.unknown()),
  }),
  reports: CASES,
})

export const LEVEL_ARTIFACT_FIXTURES = {
  levelArtifactSource: SOURCE,
  levelArtifactProof: PROOF,
}
export type LevelArtifactProof = z.output<typeof PROOF>
