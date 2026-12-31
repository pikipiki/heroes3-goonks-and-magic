import { z } from 'zod'

const EQUIPMENT_STATE = z.object({
  after: z.object({
    troopEquipment: z.object({
      troops: z.array(
        z.object({
          slot: z.number(),
          equipped: z.object({ id: z.number() }).optional(),
        }),
      ),
    }),
  }),
})
const EXPERIENCE_STATE = z.object({ totalExperience: z.number() })
const SECOND_STACK = z
  .tuple([z.unknown(), z.object({ key: z.string() })])
  .rest(z.unknown())
const DEFINITION_HASH = z.object({ definitionSha256: z.string() })
export const DAILY_EYES = z.looseObject({
  report: z.object({
    eyesStage: DEFINITION_HASH,
    'eye276rank10-equipped': z.unknown().optional(),
    'eye275rank9-equipped': z.object({
      observed: EXPERIENCE_STATE,
      after: z.object({
        armies: z.tuple([z.object({ slots: SECOND_STACK })]).rest(z.unknown()),
      }),
    }),
    'eye275rank10-equipped': z.object({
      after: z.object({
        armies: z
          .tuple([
            z.object({
              slots: z
                .tuple([z.object({ experience: z.number() })])
                .rest(z.unknown()),
            }),
          ])
          .rest(z.unknown()),
      }),
    }),
    'eye276rank9-equipped': EQUIPMENT_STATE,
  }),
})
export const RANGE_EYES = z.object({
  report: z.object({
    emeraldRange275EquippedBasic: z.object({
      phases: z.array(
        z.object({ phase: z.string(), loss: z.number().optional() }),
      ),
    }),
    emeraldRangeOtherArtifactEquippedBasic: z.unknown().optional(),
    emeraldRange273EquippedAdvanced: z.object({
      injections: z.object({ curse: z.object({ spell: z.number() }) }),
    }),
  }),
})
export const DRAGON_DAILY = z.object({
  report: z.looseObject({
    dragonlingStage: DEFINITION_HASH,
    dragonlingOwningPlayerOnly: z.object({ observed: EXPERIENCE_STATE }),
    dragonlingTownArmyExcluded: z.object({
      townAfter: z.object({
        armies: z.array(z.object({ id: z.number(), slots: SECOND_STACK })),
      }),
      before: z.object({
        towns: z.tuple([z.object({ id: z.number() })]).rest(z.unknown()),
      }),
    }),
    dragonlingDailyThresholdCountBanner: EQUIPMENT_STATE,
    dragonlingEmeraldBeforeEvolution: z.object({
      after: z.object({
        armies: z
          .tuple([
            z.object({
              slots: z.tuple([z.object({ key: z.string() })]).rest(z.unknown()),
            }),
          ])
          .rest(z.unknown()),
      }),
    }),
  }),
})
