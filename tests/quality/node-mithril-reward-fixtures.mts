import { z } from 'zod'
import { MITHRIL_FIXTURES } from './node-mithril-fixtures.mts'
const LIVE = MITHRIL_FIXTURES.mithrilLive
const COMMON = LIVE.omit({
  reports: true,
  upstreamReference: true,
  programFileSha256: true,
  classic: true,
  legacyConsumer: true,
})
const REPORT = z.looseObject({
  passed: z.boolean(),
  errors: z.array(z.unknown()),
  engineSha256: z.string(),
})
const SCREEN = z.object({
  viewport: z.object({ width: z.number() }),
  input: z.string(),
})
const FRAGMENTS = z.array(z.object({ text: z.string(), sha256: z.string() }))
const DELTA = z.tuple([
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
  z.number(),
])
const ARCHIVE = LIVE.shape.archive.extend({
  finalDockerRuntimeComparison: z.array(z.object({ identical: z.boolean() })),
})
const GEOMETRY = z.object({ w: z.number(), h: z.number(), radius: z.string() })
const BUTTON = z.looseObject({ geometry: GEOMETRY })
const INTERFACE = z.object({ passed: z.boolean(), cases: z.array(BUTTON) })
const PICKUP = SCREEN.extend({
  name: z.enum([
    'campfire',
    'gold',
    'guarded',
    'wood',
    'rare',
    'large',
    'small',
    'native-fractional-gold',
    'shared-counter',
  ]),
  active: z.boolean(),
  nativeSaveReloadBeforePickup: z.boolean(),
  source170FrozenAcrossChangedDefaults: z.boolean(),
  pairedStringPreserved: z.boolean(),
  nativeSaveVersion: z.number(),
  delta: DELTA,
})
const PICKUPS = REPORT.extend({ scenarios: z.tuple([PICKUP]).rest(PICKUP) })
const ONE_TIME = PICKUP.extend({
  readyCounterMessage: z.string(),
  sourceCounterMessage: z.string(),
  oneTimePassPreserved: z.boolean(),
})
const DISABLED = z.object({
  originalGuardsRetained: z.boolean().optional(),
  delta: DELTA.optional(),
})
const LEGACY = z.object({
  noRetroactiveReplacement: z.boolean(),
  inputVersion: z.number(),
  outputVersion: z.number(),
})
const BINARY = z.object({
  file: z.string(),
  sha256: z.string(),
  staticOnly: z.boolean(),
  runtimeExecuted: z.boolean(),
})
const REPLACEMENT = COMMON.extend({
  servedEngineSha256: z.string(),
  upstreamReference: z.object({
    sourceFragments: FRAGMENTS,
    binaryReference: BINARY,
  }),
  reports: z
    .object({
      touchLandscape: PICKUPS,
      touchPortrait: PICKUPS,
      desktopMouse: PICKUPS,
    })
    .catchall(PICKUPS),
  amounts: PICKUPS,
  inherited: z.record(z.string(), PICKUPS),
  oneTime: REPORT.extend({ scenarios: z.tuple([ONE_TIME]).rest(ONE_TIME) }),
  disabled: REPORT.extend({ scenarios: z.array(DISABLED) }),
  legacyConsumer: REPORT.extend({
    scenarios: z.tuple([LEGACY]).rest(z.unknown()),
  }),
  ui: INTERFACE,
  archive: ARCHIVE,
})
const WEEK = SCREEN.extend({
  nativeSaveReload: z.boolean(),
  frozenChoiceAcrossChangedDefaults: z.boolean(),
  noCompounding: z.boolean(),
  purchaseDoesNotDoubleCurrentStock: z.boolean(),
  rewards: z.array(z.number()),
  mode: z.string(),
})
const WEEKS = REPORT.extend({ scenarios: z.tuple([WEEK]).rest(WEEK) })
const REWARD = z.object({ delta: DELTA, source36Disabled: z.boolean() })
const REWARDS = REPORT.extend({ scenarios: z.array(REWARD) })
const OPTION = z.object({
  nativeSaveReload: z.boolean(),
  frozenAcrossChangedDefaults: z.boolean(),
  active: z.boolean(),
  initial: z.string(),
  next: z.string(),
})
const PRIOR = z.object({
  inputSaveVersion: z.number(),
  outputSaveVersion: z.number(),
  rewards: z.array(z.number()),
  source171NotRetroactivelyEnabled: z.boolean(),
})
const WINDMILL = z.object({
  upgraded: z.array(DELTA),
  baseline: z.array(DELTA),
})
const WEEKLY = COMMON.extend({
  upstreamReference: z.object({ sourceFragments: FRAGMENTS }),
  reports: z
    .object({ touchPortrait: WEEKS, desktopMouse: WEEKS })
    .catchall(WEEKS),
  controls: z.record(z.string(), WEEKS),
  sourceRewards: z.object({ garden: REWARDS, windmill: REWARDS }),
  sourceRewardDisabled: REWARDS,
  sourceOptionReads: REPORT.extend({ scenarios: z.array(OPTION) }),
  legacyConsumer: REPORT.extend({
    scenarios: z.tuple([PRIOR]).rest(z.unknown()),
  }),
  windmillUpgrade: REPORT.extend({
    scenarios: z.tuple([WINDMILL]).rest(z.unknown()),
  }),
  ui: INTERFACE,
  archive: ARCHIVE,
})
export const MITHRIL_REWARDS = {
  mithrilWeekly: WEEKLY,
  mithrilReplacement: REPLACEMENT,
}
export type WeeklyProof = z.output<typeof WEEKLY>
export type ReplacementProof = z.output<typeof REPLACEMENT>
export type MithrilReport = z.output<typeof REPORT>
