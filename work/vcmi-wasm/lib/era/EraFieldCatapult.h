#pragma once

#include "../battle/Unit.h"

namespace era_compat::war_machines
{
inline BonusSourceID fieldCatapultSource()
{
	return BonusSourceID(SecondarySkill(SecondarySkill::BALLISTICS));
}

inline bool isFieldCatapult(const battle::Unit & unit)
{
	return unit.creatureIndex() == CreatureID::CATAPULT
		&& unit.hasBonus(Selector::type()(BonusType::ENEMY_DEFENCE_REDUCTION).And(Selector::source(BonusSource::SECONDARY_SKILL, fieldCatapultSource())));
}
}
