import { z } from 'zod'

const LIMIT = z.object({ creature: z.string(), includeUpgrades: z.boolean() })
const MODIFIER = z.object({
  val: z.number(),
  duration: z.string(),
  limiters: LIMIT.optional(),
})
const FAMILY_MODIFIER = MODIFIER.extend({
  limiters: LIMIT.extend({ type: z.string() }),
})
const PRICE = z.object({ gold: z.number() })
const REWARD = z.object({
  resources: PRICE,
  limiter: z.object({ resources: PRICE }),
})
const TOWER_REWARD = REWARD.extend({
  bonuses: z.tuple([FAMILY_MODIFIER]).rest(MODIFIER),
})
const SHOP_REWARD = REWARD.extend({ artifacts: z.array(z.unknown()) })
const SHOP = z.object({ visitMode: z.string(), rewards: z.array(SHOP_REWARD) })
const TOWER = z.object({
  visitMode: z.string(),
  canRefuse: z.boolean(),
  rewards: z.array(TOWER_REWARD),
})
const OBJECTS = z.object({
  emeraldTower: z.object({ types: z.object({ emeraldTower: TOWER }) }),
  bannerOutfitter: z.object({ types: z.object({ bannerOutfitter: SHOP }) }),
})
const BONUSES = z.looseObject({
  familyFocus: z.object({ limiters: LIMIT }).optional(),
})
const SPECIALTY = z.object({
  bonuses: BONUSES,
  creature: z.string().optional(),
  secondary: z.string().optional(),
})
const HERO = z.object({
  specialty: SPECIALTY,
  images: z.record(z.string(), z.string()).optional(),
})
const HEROES = z
  .object({
    gardienGoonk: HERO,
    goonkEngineer: HERO,
    goonkArcanist: HERO.extend({ spellbook: z.array(z.string()) }),
  })
  .catchall(HERO)
const CHANCES = z.record(z.string(), z.number())
const CLASS = z.object({
  faction: z.string(),
  lowLevelChance: CHANCES,
  highLevelChance: CHANCES,
})
const BANNER = z.object({ type: z.array(z.string()), slot: z.string() })

const RESOURCES = z.record(z.string(), z.number())
const STAT_FIELDS = z.record(z.string(), z.union([z.number(), RESOURCES]))
const BASE_STATS = z.looseObject({ cost: z.array(z.number()) })
const COST_ROW = z.object({
  nativeId: z.number(),
  sourceId: z.number(),
  nativeKey: z.string(),
  town: z.string(),
  after: RESOURCES,
  changed: z.boolean(),
})
const BUILDING = z.object({ cost: RESOURCES })
const TOWN = z.object({
  town: z.object({ buildings: z.record(z.string(), BUILDING) }),
})

const NAMES = z.array(z.string())
const EVOLUTION = z.object({
  town: z.string(),
  from: z.string(),
  to: z.string(),
  hallId: z.number(),
  cost: RESOURCES,
})
const DWELLING = z.object({
  cost: RESOURCES,
  upgrades: z.string(),
  requires: NAMES,
})
type EvolutionChain = { at(index: -1): string } & string[]

function hasEvolutionChain(value: unknown): value is EvolutionChain {
  return NAMES.min(1).safeParse(value).success
}

const CHAIN = z.custom<EvolutionChain>(hasEvolutionChain)
const TIER_SLOT = z.unknown()
const FINAL_TOWN = z.object({
  buildings: z.object({ dwellingUp3Lvl7: DWELLING }),
  buildingsIcons: z.string(),
  creatures: z
    .tuple([
      TIER_SLOT,
      TIER_SLOT,
      TIER_SLOT,
      TIER_SLOT,
      TIER_SLOT,
      TIER_SLOT,
      CHAIN,
    ])
    .rest(z.unknown()),
  hallSlots: z.array(z.array(NAMES)),
})
const STACK_BONUS = z.object({ bonus: z.object({ type: z.string() }) })
const DEFINITIONS = z.record(
  z.string(),
  z.object({
    upgrades: NAMES.optional(),
    stackExperience: z.array(STACK_BONUS).optional(),
  }),
)

const CRYSTAL_BASE = z.object({ hitPoints: z.number() })
const CRYSTAL_RESOURCES = z.object({
  dailyResources: z.object({
    resource: z.string(),
    amount: z.number(),
    goldPerCreature: z.number(),
  }),
})
const CRYSTAL_TIERS = z.object({
  'tum-era:eraCreature267': CRYSTAL_RESOURCES,
  'tum-era:eraCreature268': CRYSTAL_RESOURCES.extend({
    physicalBlock: z.object({ values: z.array(z.number()) }),
  }),
})

const LEARNING_VECTOR = z.object({
  level: z.int(),
  learning: z.int(),
  specialist: z.boolean(),
  powerBits: z.uint32(),
})

export const PROGRESSION_FIXTURES = {
  learningPower: z.object({ vectors: z.array(LEARNING_VECTOR) }),
  creatureCorpus: z.record(z.string(), z.string()),
  reviewedCrystal: z.object({
    eraCreature265: CRYSTAL_BASE,
    eraCreature266: CRYSTAL_BASE,
  }),
  crystalChain: z.object({
    'core:crystalDragon': CRYSTAL_BASE.extend({
      abilities: z.object({ magicResistance: z.unknown() }),
      upgrades: z.array(z.string()),
    }),
    eraCreature267: z.object({ upgrades: z.array(z.string()) }),
    eraCreature268: z.object({ upgrades: z.array(z.string()).nullish() }),
  }),
  crystalRuntime: z.object({
    creatures: CRYSTAL_TIERS.catchall(
      z.object({ dailyResources: z.unknown().optional() }),
    ),
  }),
  battleMapping: z.object({
    ac_mapping: z.array(z.object({ id: z.number() })),
  }),
  landingEffects: z.object({ creatures: z.record(z.string(), z.unknown()) }),
  landingArchive: z.object({ sourceArchiveSha256: z.string() }),
  experienceCorpus: z.object({ source: z.string(), installed: z.string() }),
  creatureConfigs: z.object({
    cfg: z.record(z.string(), z.object({ text: z.string() })),
  }),
  progressionManifest: z.object({
    objects: NAMES,
    french: z.object({ translations: NAMES }),
  }),
  redBonesDragon: z.object({
    redBonesDragon: z.object({
      abilities: z.object({ ab1: z.object({ icon: z.unknown().optional() }) }),
    }),
  }),
  finalEvolutions: z.object({ rows: z.array(EVOLUTION) }),
  finalTown: z.record(z.string(), z.object({ town: FINAL_TOWN })),
  townPack: z.object({ creatures: NAMES, objects: NAMES, factions: NAMES }),
  townReference: z.object({
    artifactKeys: NAMES,
    objects: NAMES,
    freshCreatureSourceIds: z.array(z.number()),
    experienceProfileKeys: NAMES,
  }),
  townDefinitions: DEFINITIONS,
  townArtifacts: z.record(z.string(), z.unknown()),
  townIdentities: z.object({ creatures: z.record(z.string(), z.string()) }),
  townExperience: z.object({ creatures: z.record(z.string(), z.unknown()) }),
  statChanges: z.record(z.string(), STAT_FIELDS),
  statSources: z.record(z.string(), BASE_STATS),
  upgradePrices: z.object({ rows: z.array(COST_ROW) }),
  townBuildings: z.record(z.string(), TOWN),
  immunityClasses: z.record(z.string(), z.unknown()),
  progressionObjects: OBJECTS,
  troopBanners: z.record(z.string(), BANNER),
  bannerDescriptions: z.record(z.string(), z.looseObject({})),
  specialistHeroes: HEROES,
  specialistClasses: z.record(z.string(), CLASS),
}
