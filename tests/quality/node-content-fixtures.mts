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
const TERRAIN_TEMPLATE = z.looseObject({
  allowedTerrains: z.array(z.string()).optional(),
})
const TEMPLATE_GROUP = z.looseObject({
  templates: z.record(z.string(), TERRAIN_TEMPLATE).optional(),
})
const OBJECT_GROUP = z.looseObject({
  types: z.record(z.string(), TEMPLATE_GROUP).optional(),
})
const PROFILE_CREATURE = z.object({
  faction: z.string(),
  level: z.literal([1, 2, 3, 4, 5, 6, 7]),
  upgrades: z.exactOptional(z.array(z.string()).nullable()),
  stackExperience: z.array(z.unknown()),
})
const EXPERIENCE_CONFIG = z.union([
  z.record(z.string(), PROFILE_CREATURE),
  z.object({ creatures: z.record(z.string(), z.unknown()) }),
])

const JOURNEY_PROOF = z.looseObject({
  job: z.string(),
  file: z.string(),
  test: z.exactOptional(z.string()),
})
const JOURNEY_STATE = z.looseObject({
  proof: z.exactOptional(z.array(JOURNEY_PROOF)),
  notApplicable: z.exactOptional(z.string()),
  missing: z.exactOptional(z.string()),
  candidates: z.exactOptional(z.array(z.string())),
})
const PLAYER_JOURNEY = z.looseObject({
  name: z.string(),
  area: z.string(),
  code: z.array(z.string()),
  success: z.exactOptional(JOURNEY_STATE),
  failure: z.exactOptional(JOURNEY_STATE),
  cancellation: z.exactOptional(JOURNEY_STATE),
  resume: z.exactOptional(JOURNEY_STATE),
  engine: z.exactOptional(JOURNEY_STATE),
})
const FIRST_PLAYER_JOURNEY = PLAYER_JOURNEY.extend({
  success: JOURNEY_STATE.extend({
    proof: z.tuple([JOURNEY_PROOF], JOURNEY_PROOF),
  }),
})

const SPRITE_SEQUENCE = z.object({
  group: z.number(),
  frames: z.tuple([z.string()]).rest(z.string()),
})
const SPRITE_GRAPHICS = z.object({ animation: z.string(), map: z.string() })

const TOWN_ROW = z.array(z.string())
const SLOT_ROW = z.tuple([z.unknown(), z.unknown(), TOWN_ROW]).rest(z.unknown())
const NECROPOLIS = z.object({
  creatures: z
    .tuple([
      z.unknown(),
      z.unknown(),
      z.unknown(),
      z.unknown(),
      z.unknown(),
      z.unknown(),
      TOWN_ROW,
    ])
    .rest(z.unknown()),
  buildings: z.object({
    dwellingUp3Lvl7: z.looseObject({ upgrades: z.string() }),
  }),
  hallSlots: z
    .tuple([z.unknown(), z.unknown(), z.unknown(), z.unknown(), SLOT_ROW])
    .rest(z.unknown()),
})
const DRAGON = z.object({
  hitPoints: z.number(),
  speed: z.number(),
  attack: z.number(),
  defense: z.number(),
  damage: z.object({ min: z.number(), max: z.number() }),
  cost: z.object({ gold: z.number(), mercury: z.number() }),
  abilities: z.object({
    regeneration: z.object({ val: z.number() }),
    noRetaliation: z.object({ type: z.string() }),
  }),
})
const BOOK = z.object({
  bonuses: z.unknown(),
  graphics: z.looseObject({ scenarioBonus: z.string() }),
})
const HALL_ICON = z.object({ frame: z.number(), file: z.string().optional() })

const CALL_SCENARIO = z.looseObject({
  kind: z.string(),
  cases: z.array(z.unknown()).optional(),
})
const CALL_REPORT = z.object({
  passed: z.boolean(),
  errors: z.array(z.unknown()),
  engineSha256: z.string(),
  scenarios: z.array(CALL_SCENARIO),
})
const CALL_CONTROL = z.object({
  scenarios: z.tuple([z.object({ text: z.string() })]).rest(z.unknown()),
})

const EVOLUTION = z.enum([
  'guardianOfZeus',
  'antichrist',
  'redBonesDragon',
  'nightmareHydra',
])
const CREATURE_ART = z.object({
  graphics: z.object({ animation: z.string() }).catchall(z.string()),
})
const EVOLVED_ART = z
  .object({ graphics: z.object({ animation: z.string() }) })
  .optional()
const ART_REPORT = z.object({
  key: z.string(),
  final: EVOLUTION,
  assets: z.array(
    z.object({ field: z.string(), sha256: z.string().optional() }),
  ),
})

const HERO_PORTRAIT = z.object({
  texts: z.object({ name: z.string().optional() }).optional(),
  images: z.object({ large: z.string() }).optional(),
})
export type HeroPortraitFixture = z.output<typeof HERO_PORTRAIT>

const ROSTER_FAMILY = z.object({ units: z.array(z.object({ id: z.string() })) })
const TIER = z.array(z.unknown())
const TOWN_ROSTER = z.object({
  town: z.object({
    creatures: z.tuple([
      TIER,
      TIER,
      TIER,
      TIER,
      TIER,
      TIER,
      TIER,
      z.array(z.string()),
    ]),
  }),
})

const ANIMATED_CREATURE = z.object({
  name: z.object({ singular: z.string() }),
  graphics: z.object({
    animation: z.string(),
    animationTime: z.object({ idle: z.number() }),
    iconSmall: z.string(),
    iconLarge: z.string(),
  }),
})

export const CONTENT_FIXTURES = {
  packedManifest: z.object({
    files: z.tuple([z.object({ hash: z.string() })]).rest(z.unknown()),
  }),
  animatedCreatures: z.record(z.string(), ANIMATED_CREATURE),
  portraitAudit: z.object({ rosters: z.array(ROSTER_FAMILY) }),
  portraitTowns: z.record(z.string(), TOWN_ROSTER),
  portraitManifest: z.object({
    heroes: z.array(z.string()),
    french: z.object({ translations: z.array(z.string()) }),
  }),
  portraitTranslations: z.record(z.string(), z.string()),
  portraitHeroes: z.record(z.string(), HERO_PORTRAIT),
  levelEightEvolution: z.object({
    guardianOfZeus: EVOLVED_ART,
    antichrist: EVOLVED_ART,
    redBonesDragon: EVOLVED_ART,
    nightmareHydra: EVOLVED_ART,
  }),
  levelEightPatch: z.record(z.string(), CREATURE_ART),
  levelEightReport: z.object({ creatures: z.array(ART_REPORT) }),
  levelEightManifest: z.object({ creatures: z.array(z.string()) }),
  numericCalls: z.looseObject({
    engineSha256: z.string(),
    sourceBindings: z.record(z.string(), z.string()),
    oldReaderControl: z.object({
      v4RejectedBeforeScriptExecution: z.boolean(),
    }),
    legacyConventionBefore: CALL_CONTROL,
    legacyConventionAfter: CALL_CONTROL,
    reports: z.record(z.string(), CALL_REPORT),
    previousEngineSave: z.object({ passed: z.boolean() }),
  }),
  upgradeManifest: z.object({
    depends: z.array(z.string()),
    compatibility: z.object({ min: z.string() }),
    settings: z.object({
      combat: z.object({ badLuckChance: z.array(z.number()) }),
    }),
  }),
  upgradeBooks: z.record(z.string(), BOOK),
  upgradeDragon: z.object({
    redBonesDragon: DRAGON,
    'wake-of-gods.level8units:bloodDragon': z.object({ upgrades: TOWN_ROW }),
  }),
  upgradeNecropolis: z.object({
    'core:necropolis': z.object({ town: NECROPOLIS }),
  }),
  hallIcons: z.object({ images: z.array(HALL_ICON) }),
  goonkGraphics: z.record(z.string(), z.object({ graphics: SPRITE_GRAPHICS })),
  anatomyPolicy: z.object({
    maxArms: z.number(),
    maxFeet: z.number(),
    attachedNose: z.boolean(),
    adibouNose: z.string(),
    grades: z.array(z.string()),
    states: z.array(z.string()),
  }),
  animationFrames: z.object({
    sequences: z.tuple([SPRITE_SEQUENCE]).rest(SPRITE_SEQUENCE),
  }),
  playerJourneys: z.looseObject({
    jobs: z.record(z.string(), z.array(z.string())),
    sharedModules: z.record(z.string(), z.string()),
    journeys: z.tuple([FIRST_PLAYER_JOURNEY], PLAYER_JOURNEY),
    acceptedGaps: z.array(z.string()),
  }),
  experienceConfig: EXPERIENCE_CONFIG,
  terrainCatalogue: z.record(z.string(), z.unknown()),
  terrainTemplates: z.record(z.string(), OBJECT_GROUP),
  runtimePolicy: z.looseObject({
    creatures: z.record(z.string(), z.unknown()),
  }),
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
