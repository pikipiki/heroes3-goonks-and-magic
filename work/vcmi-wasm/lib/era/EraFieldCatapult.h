#pragma once

#include "../battle/Unit.h"

namespace era_compat::war_machines
{
inline BonusSourceID fieldCatapultSource()
{
	return BonusSourceID(SecondarySkill(SecondarySkill::BALLISTICS));
}

inline BonusSourceID fireballCatapultSource()
{
	return BonusSourceID(BonusCustomSource(0x574F4736));
}

inline bool isFireballCatapult(const battle::Unit & unit)
{
	return unit.creatureIndex() == CreatureID::CATAPULT
		&& unit.hasBonus(Selector::source(BonusSource::OTHER, fireballCatapultSource()));
}

inline bool isFieldCatapult(const battle::Unit & unit)
{
	return unit.creatureIndex() == CreatureID::CATAPULT
		&& (isFireballCatapult(unit)
			|| unit.hasBonus(Selector::type()(BonusType::ENEMY_DEFENCE_REDUCTION).And(Selector::source(BonusSource::SECONDARY_SKILL, fieldCatapultSource()))));
}
}
