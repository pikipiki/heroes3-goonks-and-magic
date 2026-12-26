const DWELLING_PREFIX = 'dwelling'
const MAGE_GUILD_PREFIX = 'mageGuild'
const HORDE_PREFIX = 'horde'
const CREATURE_FAMILY = 'creatures'
const SPELL_FAMILY = 'spells'
const GROWTH_FAMILY = 'growth'
export function townBuildingEffectFamily(buildingKey) {
  if (buildingKey.startsWith(DWELLING_PREFIX)) {
    return CREATURE_FAMILY
  }
  if (buildingKey.startsWith(MAGE_GUILD_PREFIX)) {
    return SPELL_FAMILY
  }
  if (buildingKey.startsWith(HORDE_PREFIX)) {
    return GROWTH_FAMILY
  }
  return undefined
}
