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

export const EXPERIENCE_FIXTURES = {
  admittedXp: z.object({ rows: z.array(XP_SOURCE) }),
  bankXp: z.object({ cohortSha256: z.string(), rows: z.array(BANK_XP) }),
  dwellingXp: z.object({
    cohortSha256: z.string(),
    rows: z.array(DWELLING_XP),
  }),
}
