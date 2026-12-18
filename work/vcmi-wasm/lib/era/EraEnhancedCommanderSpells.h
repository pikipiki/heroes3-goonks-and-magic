#pragma once

#include "EraEnhancedCommanderModel.h"
#include "../bonuses/Bonus.h"
#include "../constants/EntityIdentifiers.h"

namespace era_bridge::enhanced_commander
{
struct SpellProfile
{
	SpellID primary;
	SpellID followUp;
	SpellID replaced = SpellID::NONE;
};

inline SpellProfile spells(Type type)
{
	static const std::array<SpellProfile, 9> profiles{{
		{SpellID::CURE, SpellID::BLESS},
		{SpellID::SHIELD, SpellID::MIRTH},
		{SpellID::PRAYER, SpellID::NONE, SpellID::PRECISION},
		{SpellID::FIRE_SHIELD, SpellID::BLOODLUST},
		{SpellID::ANIMATE_DEAD, SpellID::NONE},
		{SpellID::BLOODLUST, SpellID::STONE_SKIN, SpellID::STONE_SKIN},
		{SpellID::STONE_SKIN, SpellID::COUNTERSTRIKE, SpellID::CURE},
		{SpellID::HASTE, SpellID::FORTUNE},
		{SpellID::SUMMON_FIRE_ELEMENTAL, SpellID::NONE, SpellID::COUNTERSTRIKE}
	}};
	return profiles.at(static_cast<std::size_t>(type));
}

inline BonusSourceID replacementSource()
{
	return BonusSourceID(BonusCustomSource(0x574f4734));
}
}
