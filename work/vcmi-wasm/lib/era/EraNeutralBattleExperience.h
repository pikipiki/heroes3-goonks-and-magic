#pragma once
#include "EraMapRulesModel.h"
#include "EraSourceCreatureLevels.h"
#include "../CPlayerState.h"
#include "../StartInfo.h"
#include "../battle/BattleInfo.h"
#include "../mapObjects/CGHeroInstance.h"

namespace era_compat::neutral_experience
{
class EncounterStack final : public CStackInstance
{
	int encounterRank;

public:
	EncounterStack(const CStackInstance & stored, IGameInfoCallback * callback, int rank)
		: CStackInstance(callback, stored.getId(), stored.getCount()), encounterRank(rank)
	{
		setArmy(const_cast<CArmedInstance *>(stored.getArmy()));
		restoreExperience(getExperienceThreshold(rank) * getCount());
	}

	bool canGainExperience() const override { return true; }
	int getExpRank() const override { return encounterRank; }
};

inline bool eligibleEncounter(MapObjectID object)
{
	switch (object.getNum())
	{
		case Obj::MONSTER: case Obj::CREATURE_GENERATOR1: case Obj::CREATURE_GENERATOR2:
		case Obj::CREATURE_GENERATOR3: case Obj::CREATURE_GENERATOR4: case Obj::CREATURE_BANK:
		case Obj::PYRAMID: case Obj::DERELICT_SHIP: case Obj::SHIPWRECK: case Obj::SHIPWRECK_SURVIVOR:
		case Obj::DRAGON_UTOPIA: case Obj::CRYPT: case Obj::GARRISON: case Obj::GARRISON2:
		case Obj::TOWN:
			return true;
		default:
			return false;
	}
}

inline std::unique_ptr<CStackInstance> battleBase(const BattleInfo & battle, const CStackInstance & stored)
{
	const auto * attacker = battle.battleGetFightingHero(BattleSide::ATTACKER);
	const auto * defender = stored.getArmy();
	if (!attacker || !defender || !era_compat::map_rules::state(*attacker->cb)["rules"]["231"].Bool())
		return {};

	auto & callback = *attacker->cb;
	const auto * player = callback.getPlayerState(attacker->getOwner());
	const auto * start = callback.getStartInfo();
	if (!player || !player->isHuman() || !start || !eligibleEncounter(defender->ID))
		return {};

	const auto sourceLevel = era_bridge::sourceCreatureLevelForKey(stored.getType()->getJsonKey());
	if (!sourceLevel)
		return {};

	constexpr std::array intervals{14, 7, 5, 4, 3};
	const auto difficulty = static_cast<int>(start->getDifficulty());
	const auto baseRank = (callback.getDate(Date::DAY) - 1) / intervals.at(difficulty);
	const auto rank = std::min({10, baseRank / (*sourceLevel / 2 + 1), static_cast<int>(attacker->level) + difficulty});
	if (rank < 1)
		return {};

	return std::make_unique<EncounterStack>(stored, &callback, rank);
}
}
