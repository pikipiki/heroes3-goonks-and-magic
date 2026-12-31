import { z } from 'zod'

const CREATURE_FOCUS = z.object({
  reference: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  origin: z.unknown(),
  centers: z.object({
    '2': z.array(z.unknown()),
    '12': z.array(z.unknown()).optional(),
  }),
})
const XP_SOURCE = z.object({ sourceId: z.number() })
const XP_SPELL = XP_SOURCE.extend({ spell: z.number() })
const DWELLING_XP = XP_SPELL.extend({ existingSourceOwner: z.boolean() })
const BANK_XP = XP_SPELL.extend({ code: z.string(), cacheSlot: z.number() })
const SOUND_ENTRY = z.object({
  sound: z.object({ attack: z.string(), shoot: z.string().optional() }),
})
const TILE_EXAMPLE = z.object({
  writtenInt32: z.number(),
  subsequentRead: z.number(),
})
const PACK_FILE = z.object({ file: z.string() })
const SOURCE_PACK = z.object({ files: z.array(PACK_FILE), sha256: z.string() })
const RESOURCE = z.number()
const MINE_DAY = z.looseObject({
  resources: z.tuple([
    RESOURCE,
    RESOURCE,
    RESOURCE,
    RESOURCE,
    RESOURCE,
    RESOURCE,
    RESOURCE,
    RESOURCE,
  ]),
})
const MINE_SCENARIO = z.looseObject({
  name: z.string(),
  daily: z.tuple([MINE_DAY]).rest(MINE_DAY),
})
const MINE_REPORT = z.looseObject({ scenarios: z.array(MINE_SCENARIO) })
const MINE_CONTROL = z.looseObject({
  scenarios: z.tuple([z.looseObject({})]).rest(z.unknown()),
})
const SOURCE_REGION = z.object({ text: z.string(), textSha256: z.string() })
export const CONTENT_FIXTURES = {
  sourcePacks: z.object({
    packs: z.array(SOURCE_PACK),
    reborn: z.looseObject({}),
  }),
  mineReference: z.object({
    upstream: z.looseObject({}),
    contract: z.record(z.string(), z.unknown()),
    nativeCompatibility: z.looseObject({}),
    sourceRegions: z.array(SOURCE_REGION),
  }),
  mineProof: z.looseObject({
    sourceBindings: z.record(z.string(), z.string()),
    nativeBuild: z.looseObject({}),
    linuxSanitizers: z.looseObject({}),
    sourceAudit: z.looseObject({}),
    serialization: z.looseObject({}),
    reports: z.object({ touchLandscape: MINE_REPORT }).catchall(MINE_REPORT),
    legacyConsumers: z.record(z.string(), MINE_CONTROL),
    oldReaderControl: MINE_CONTROL,
    regressions: z.record(z.string(), z.looseObject({})),
  }),
  admittedXp: z.object({ rows: z.array(XP_SOURCE) }),
  bankXp: z.object({ cohortSha256: z.string(), rows: z.array(BANK_XP) }),
  dwellingXp: z.object({ rows: z.array(DWELLING_XP) }),
  creatureFocus: z.record(z.string(), CREATURE_FOCUS),
  creatureSounds: z.record(z.string(), SOUND_ENTRY),
  tileReference: z.looseObject({
    regions: z.array(z.unknown()),
    selectors: z.looseObject({ acceptedCounts: z.array(z.number()) }),
    contract: z.looseObject({ examples: z.array(TILE_EXAMPLE) }),
  }),
}
