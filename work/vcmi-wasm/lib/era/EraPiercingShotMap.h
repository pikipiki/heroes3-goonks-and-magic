#pragma once

#include "EraCampaignCreatureAttributes.h"
#include "EraPiercingShotBonuses.h"

namespace era_compat::piercing_shot
{
inline void apply(CGameState & game)
{
	for(const auto native : {archerId, marksmanId})
	{
		const auto creature = CreatureID(native).toCreature();
		auto bonus = std::make_shared<Bonus>(BonusDuration::PERMANENT, BonusType::NONE, BonusSource::OTHER, 1, BonusSourceID());
		bonus->stacking = marker;
		bonus->hidden = true;
		bonus->limiter = std::make_shared<CCreatureTypeLimiter>(*creature, false);
		game.globalEffects.addNewBonus(bonus);
	}
	namespace attributes = era_campaign_creature_attributes;
	const CreatureID upgraded(marksmanId);
	attributes::apply(game, upgraded, 'A', attributes::current(game, upgraded, 'A') + 2);
	attributes::apply(game, upgraded, 'D', attributes::current(game, upgraded, 'D') + 1);
	attributes::apply(game, upgraded, 'E', attributes::current(game, upgraded, 'E') + 2);
	attributes::apply(game, upgraded, 'N', attributes::current(game, upgraded, 'N') / 2);
}

}
