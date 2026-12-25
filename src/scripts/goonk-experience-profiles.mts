type CreatureLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7
type ExperienceCurve = readonly [number, number, number]

const levelExperience: Readonly<Record<CreatureLevel, ExperienceCurve>> = {
  1: [17500, 12250, 50],
  2: [35000, 21000, 45],
  3: [52500, 26250, 40],
  4: [70000, 28000, 35],
  5: [87500, 26250, 30],
  6: [105000, 21000, 25],
  7: [122500, 12250, 20],
}

const finalUpgradeExperience: ExperienceCurve = [147000, 14700, 20]

export interface ExperienceProfile {
  fullRank10: number
  rank11Extra: number
  battlePercent: number
  experienceMultiplier: number
  upgradeMultiplier: number
}

export interface GoonkCreature {
  readonly level: CreatureLevel
  readonly faction?: string
  readonly upgrades?: readonly string[] | null
}

export function levelExperienceProfile(
  creature: GoonkCreature,
): ExperienceProfile {
  const finalUpgrade = creature.level === 7 && !creature.upgrades?.length
  const [fullRank10, rank11Extra, battlePercent] = finalUpgrade
    ? finalUpgradeExperience
    : levelExperience[creature.level]

  return {
    fullRank10,
    rank11Extra,
    battlePercent,
    experienceMultiplier: 1,
    upgradeMultiplier: 0.75,
  }
}

export function addGoonkExperienceProfiles(
  profiles: Record<string, ExperienceProfile>,
  creatures: Readonly<Record<string, GoonkCreature>>,
): Record<string, ExperienceProfile> {
  for (const [creatureId, creature] of Object.entries(creatures)) {
    const key = 'goonk:' + creatureId
    if (creature.faction === 'goonk' && !profiles[key]) {
      profiles[key] = levelExperienceProfile(creature)
    }
  }

  return profiles
}
