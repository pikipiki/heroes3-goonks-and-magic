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

export const EXPERIENCE_FIXTURES = {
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
