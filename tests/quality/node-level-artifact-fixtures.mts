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

const OPENING_BONUS = z.looseObject({ type: z.string() })
const REVIEWED_ITEM = z.object({
  slot: z.array(z.string()),
  bonuses: z.record(z.string(), OPENING_BONUS),
})
const CRYSTAL = z.object({
  hitPoints: z.number(),
  upgrades: z.array(z.string()).optional(),
})
const BANK_REWARD = z.object({
  guards: z.array(z.object({ amount: z.number() })),
})
const BANK_DEFINITION = z.object({
  rewards: z.array(BANK_REWARD),
  eraBankGuardSlots: z.array(z.number()).optional(),
})
const SKILL_RANK = z.object({
  effects: z.object({ power: z.object({ subtype: z.string() }) }),
})
const CLOAK_POWER = z.object({
  type: z.string(),
  subtype: z.string(),
  addInfo: z.number(),
})

export const LEVEL_ARTIFACT_FIXTURES = {
  priorityArtifacts: z
    .object({
      artifact192: REVIEWED_ITEM,
      artifact194: REVIEWED_ITEM,
      artifact195: REVIEWED_ITEM,
      artifact210: REVIEWED_ITEM,
      artifact254: REVIEWED_ITEM,
    })
    .catchall(REVIEWED_ITEM),
  dailyConversions: z.object({
    artifacts: z.object({
      'tum-era:artifact223': z.object({
        dailyConversions: z.array(z.object({ from: z.string() })),
      }),
    }),
  }),
  installedArtifacts: z.record(z.string(), z.unknown()),
  registeredObjects: z.object({ objects: z.array(z.string()) }),
  priorityBank: z.object({
    'core:creatureBank': z.object({
      types: z.record(z.string(), BANK_DEFINITION),
    }),
  }),
  reviewedCrystals: z.object({
    eraCreature265: CRYSTAL,
    eraCreature266: CRYSTAL.extend({
      abilities: z.record(z.string(), OPENING_BONUS),
    }),
  }),
  completedCrystals: z.object({
    eraCreature267: CRYSTAL,
    eraCreature268: CRYSTAL,
    'core:crystalDragon': CRYSTAL,
  }),
  necromancyRanks: z.object({
    'core:necromancy': z.object({
      basic: SKILL_RANK,
      advanced: SKILL_RANK,
      expert: SKILL_RANK,
    }),
  }),
  necromancyCloak: z.object({
    'core:cloakOfTheUndeadKing': z.object({
      bonuses: z.record(z.string(), CLOAK_POWER),
    }),
  }),

  levelArtifactSource: SOURCE,
  levelArtifactProof: PROOF,
}
export type LevelArtifactProof = z.output<typeof PROOF>
