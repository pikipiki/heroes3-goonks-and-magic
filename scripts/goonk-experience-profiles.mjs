const levelExperience = {
  1: [17500, 12250, 50],
  2: [35000, 21000, 45],
  3: [52500, 26250, 40],
  4: [70000, 28000, 35],
  5: [87500, 26250, 30],
  6: [105000, 21000, 25],
  7: [122500, 12250, 20],
}
const finalUpgradeExperience = [147000, 14700, 20]
export function levelExperienceProfile(creature) {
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
export function addGoonkExperienceProfiles(profiles, creatures) {
  for (const [creatureId, creature] of Object.entries(creatures)) {
    const key = 'goonk:' + creatureId
    if (creature.faction === 'goonk' && !profiles[key]) {
      profiles[key] = levelExperienceProfile(creature)
    }
  }
  return profiles
}
