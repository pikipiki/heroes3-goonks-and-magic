#pragma once

#include "../bonuses/BonusSelector.h"
#include "../bonuses/IBonusBearer.h"
#include "EraPiercingShotRules.h"

namespace era_compat::piercing_shot
{
inline constexpr int archerId = 2;
inline constexpr int marksmanId = 3;
inline constexpr auto marker = "wog:piercingShot";
inline constexpr auto spellMasteryMarker = "wog:piercingShot:spellMastery";

inline bool active(const IBonusBearer & bearer)
{
	return bearer.hasBonus(
		[](const Bonus * bonus)
		{
			return bonus->type == BonusType::NONE && bonus->stacking == marker;
		},
		marker
	);
}

inline bool marksman(CreatureID id)
{
	return id.getNum() == marksmanId;
}
}
