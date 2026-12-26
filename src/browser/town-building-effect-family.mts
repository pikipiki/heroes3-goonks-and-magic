import type { TownBuildingEffectFamily } from './town-building-effect-family.types.mts'

const DWELLING_PREFIX = 'dwelling'
const MAGE_GUILD_PREFIX = 'mageGuild'
const HORDE_PREFIX = 'horde'
const CREATURE_FAMILY: TownBuildingEffectFamily = 'creatures'
const SPELL_FAMILY: TownBuildingEffectFamily = 'spells'
const GROWTH_FAMILY: TownBuildingEffectFamily = 'growth'

export function townBuildingEffectFamily(
  buildingKey: string,
): TownBuildingEffectFamily | undefined {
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
