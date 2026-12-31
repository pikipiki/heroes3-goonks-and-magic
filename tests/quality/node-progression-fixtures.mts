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

export const PROGRESSION_FIXTURES = {
  progressionObjects: OBJECTS,
  troopBanners: z.record(z.string(), BANNER),
  bannerDescriptions: z.record(z.string(), z.looseObject({})),
  specialistHeroes: HEROES,
  specialistClasses: z.record(z.string(), CLASS),
}
